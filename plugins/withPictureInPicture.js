const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withMainActivity,
  withMainApplication,
  withDangerousMod,
  createRunOncePlugin,
  AndroidConfig,
} = require('@expo/config-plugins');

const PIP_MODULE_NAME = 'QueueMicPip';

// JS owns the decision: HostPlayerScreen enables PiP only while the host is playing
const pipModuleSource = (pkg) => `package ${pkg}

import android.os.Build
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class QueueMicPipModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = NAME

  @ReactMethod
  fun setPipConfig(enabled: Boolean, isPlaying: Boolean, canControl: Boolean) {
    pipEnabled = enabled
    pipIsPlaying = isPlaying
    pipCanControl = canControl
    reactApplicationContext.currentActivity?.let { activity ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        activity.runOnUiThread {
          try {
            val method = activity.javaClass.getMethod("updatePipActions")
            method.invoke(activity)
          } catch (e: Exception) {}
        }
      }
    }
  }

  @ReactMethod
  fun setPipEnabled(enabled: Boolean) {
    setPipConfig(enabled, true, true)
  }

  companion object {
    const val NAME = "${PIP_MODULE_NAME}"

    // Read by MainActivity.onUserLeaveHint on the UI thread, written from the JS thread
    @Volatile
    var pipEnabled = false

    @Volatile
    var pipIsPlaying = true

    @Volatile
    var pipCanControl = true
  }
}
`;

const pipPackageSource = (pkg) => `package ${pkg}

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class QueueMicPipPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == QueueMicPipModule.NAME) QueueMicPipModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
      QueueMicPipModule.NAME to ReactModuleInfo(
        QueueMicPipModule.NAME,
        QueueMicPipModule::class.java.name,
        false, // canOverrideExistingModule
        false, // needsEagerInit
        false, // isCxxModule
        false, // isTurboModule
      )
    )
  }
}
`;

const PIP_IMPORTS = [
  'import android.app.PictureInPictureParams',
  'import android.app.RemoteAction',
  'import android.app.PendingIntent',
  'import android.content.Intent',
  'import android.content.IntentFilter',
  'import android.content.BroadcastReceiver',
  'import android.content.Context',
  'import android.graphics.drawable.Icon',
  'import android.util.Rational',
  'import android.content.res.Configuration',
  'import android.os.Build',
  'import androidx.lifecycle.Lifecycle',
  'import com.facebook.react.fabric.FabricUIManager',
  'import com.facebook.react.uimanager.UIManagerHelper',
  'import com.facebook.react.uimanager.common.UIManagerType',
  'import java.util.ArrayList',
];

const PIP_METHODS = `
  private val pipActionReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      val action = intent?.action ?: return
      if (action.endsWith(".PIP_TOGGLE")) {
        QueueMicPlaybackService.emit(applicationContext, "toggle")
      } else if (action.endsWith(".PIP_SKIP")) {
        QueueMicPlaybackService.emit(applicationContext, "skip")
      }
    }
  }
  private var pipReceiverRegistered = false

  fun buildPipActions(): List<RemoteAction> {
    if (!QueueMicPipModule.pipCanControl) return emptyList()
    val actions = ArrayList<RemoteAction>()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        val isPlaying = QueueMicPipModule.pipIsPlaying
        val toggleIconRes = if (isPlaying) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play
        val toggleTitle = if (isPlaying) "Pause" else "Play"
        val toggleIntent = PendingIntent.getBroadcast(
          this,
          101,
          Intent(packageName + ".PIP_TOGGLE").setPackage(packageName),
          PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        actions.add(RemoteAction(Icon.createWithResource(this, toggleIconRes), toggleTitle, toggleTitle, toggleIntent))

        val skipIntent = PendingIntent.getBroadcast(
          this,
          102,
          Intent(packageName + ".PIP_SKIP").setPackage(packageName),
          PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        actions.add(RemoteAction(Icon.createWithResource(this, android.R.drawable.ic_media_next), "Next", "Next", skipIntent))
      } catch (e: Exception) {
        // Fallback gracefully
      }
    }
    return actions
  }

  fun updatePipActions() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        if (isInPictureInPictureMode) {
          val params = PictureInPictureParams.Builder()
            .setActions(buildPipActions())
            .build()
          setPictureInPictureParams(params)
        }
      } catch (e: Exception) {}
    }
  }

  private fun registerPipReceiverIfNeeded() {
    if (pipReceiverRegistered) return
    try {
      val filter = IntentFilter().apply {
        addAction(packageName + ".PIP_TOGGLE")
        addAction(packageName + ".PIP_SKIP")
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        registerReceiver(pipActionReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
      } else {
        registerReceiver(pipActionReceiver, filter)
      }
      pipReceiverRegistered = true
    } catch (e: Exception) {}
  }

  override fun onUserLeaveHint() {
    super.onUserLeaveHint()
    // Off unless playback is active on stage
    if (!QueueMicPipModule.pipEnabled) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        registerPipReceiverIfNeeded()
        val aspectRatio = Rational(16, 9)
        val metrics = resources.displayMetrics
        val widthPx = metrics.widthPixels
        val heightPx = (widthPx * 9) / 16
        val topPx = (metrics.density * 60).toInt()
        val rect = android.graphics.Rect(0, topPx, widthPx, topPx + heightPx)

        val params = PictureInPictureParams.Builder()
            .setAspectRatio(aspectRatio)
            .setSourceRectHint(rect)
            .setActions(buildPipActions())
            .build()
        enterPictureInPictureMode(params)
      } catch (e: Exception) {
        // Fallback gracefully on older Android or if PiP not supported
      }
    }
  }

  override fun onPictureInPictureModeChanged(isInPictureInPictureMode: Boolean, newConfig: Configuration) {
    super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
    if (isInPictureInPictureMode) {
      registerPipReceiverIfNeeded()
    }
    try {
      // RN 0.86 runs bridgeless: reactInstanceManager is unavailable, so go through ReactHost
      val reactContext = reactHost?.currentReactContext ?: return

      // The activity stays paused while in PiP, and Fabric stops mounting JS updates on host pause,
      // so the PiP layout would never render. Resume only the mounting, not the whole host (AppState stays background).
      val fabricUIManager = UIManagerHelper.getUIManager(reactContext, UIManagerType.FABRIC) as? FabricUIManager
      if (isInPictureInPictureMode) {
        fabricUIManager?.onHostResume()
      } else if (!lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
        // PiP was dismissed, not expanded; onResume restarts mounting if the app is reopened
        fabricUIManager?.onHostPause()
      }

      reactContext.emitDeviceEvent("onPictureInPictureModeChanged", isInPictureInPictureMode)
    } catch (e: Exception) {
      // Ignore if React context is not ready
    }
  }

  override fun onDestroy() {
    if (pipReceiverRegistered) {
      try {
        unregisterReceiver(pipActionReceiver)
        pipReceiverRegistered = false
      } catch (e: Exception) {}
    }
    super.onDestroy()
  }
`;


function setPiPManifest(config) {
  return withAndroidManifest(config, (modConfig) => {
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(modConfig.modResults);
    const mainActivity = mainApplication.activity?.find(
      (a) => a.$?.['android:name'] === '.MainActivity' || a.$?.['android:name']?.endsWith('MainActivity')
    );

    if (mainActivity) {
      mainActivity.$['android:supportsPictureInPicture'] = 'true';
      mainActivity.$['android:resizeableActivity'] = 'true';
    }

    // Permissions are declared once, under android.permissions in app.json
    return modConfig;
  });
}

function setPiPMainActivity(config) {
  return withMainActivity(config, (modConfig) => {
    let contents = modConfig.modResults.contents;

    // 1. Add imports if missing (prevent duplicate imports like android.os.Build)
    const missingImports = PIP_IMPORTS.filter((imp) => !contents.includes(imp));
    if (missingImports.length > 0) {
      contents = contents.replace(
        /package [^\n]+/,
        (match) => `${match}\n\n${missingImports.join('\n')}`
      );
    }

    // 2. Add PiP lifecycle methods before closing class brace if missing
    if (!contents.includes('onUserLeaveHint')) {
      const lastBraceIndex = contents.lastIndexOf('}');
      if (lastBraceIndex !== -1) {
        contents = contents.slice(0, lastBraceIndex) + PIP_METHODS + '\n}\n';
      }
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

function setPiPNativeModule(config) {
  return withDangerousMod(config, [
    'android',
    (modConfig) => {
      const pkg = AndroidConfig.Package.getPackage(modConfig);
      const sourceDir = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', ...pkg.split('.'));
      fs.mkdirSync(sourceDir, { recursive: true });
      fs.writeFileSync(path.join(sourceDir, 'QueueMicPipModule.kt'), pipModuleSource(pkg));
      fs.writeFileSync(path.join(sourceDir, 'QueueMicPipPackage.kt'), pipPackageSource(pkg));
      return modConfig;
    },
  ]);
}

function setPiPPackageRegistration(config) {
  return withMainApplication(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (!contents.includes('QueueMicPipPackage()')) {
      contents = contents.replace(
        /PackageList\(this\)\.packages\.apply \{/,
        (match) => `${match}\n          add(QueueMicPipPackage())`
      );
    }
    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

function withPictureInPicture(config) {
  config = setPiPManifest(config);
  config = setPiPMainActivity(config);
  config = setPiPNativeModule(config);
  config = setPiPPackageRegistration(config);
  return config;
}

module.exports = createRunOncePlugin(withPictureInPicture, 'withPictureInPicture', '1.0.0');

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

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class QueueMicPipModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = NAME

  @ReactMethod
  fun setPipEnabled(enabled: Boolean) {
    pipEnabled = enabled
  }

  companion object {
    const val NAME = "${PIP_MODULE_NAME}"

    // Read by MainActivity.onUserLeaveHint on the UI thread, written from the JS thread
    @Volatile
    var pipEnabled = false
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

const PIP_IMPORTS = `import android.app.PictureInPictureParams
import android.util.Rational
import android.content.res.Configuration
import androidx.lifecycle.Lifecycle
import com.facebook.react.fabric.FabricUIManager
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.common.UIManagerType`;

const PIP_METHODS = `
  override fun onUserLeaveHint() {
    super.onUserLeaveHint()
    // Off unless the host is playing: guests, other screens and the app's own outgoing intents leave normally
    if (!QueueMicPipModule.pipEnabled) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        val aspectRatio = Rational(16, 9)
        val metrics = resources.displayMetrics
        val widthPx = metrics.widthPixels
        val heightPx = (widthPx * 9) / 16
        val topPx = (metrics.density * 60).toInt()
        val rect = android.graphics.Rect(0, topPx, widthPx, topPx + heightPx)

        val params = PictureInPictureParams.Builder()
            .setAspectRatio(aspectRatio)
            .setSourceRectHint(rect)
            .build()
        enterPictureInPictureMode(params)
      } catch (e: Exception) {
        // Fallback gracefully on older Android or if PiP not supported
      }
    }
  }

  override fun onPictureInPictureModeChanged(isInPictureInPictureMode: Boolean, newConfig: Configuration) {
    super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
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

    // 1. Add imports if missing
    if (!contents.includes('PictureInPictureParams')) {
      contents = contents.replace(
        /package [^\n]+/,
        (match) => `${match}\n\n${PIP_IMPORTS}`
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

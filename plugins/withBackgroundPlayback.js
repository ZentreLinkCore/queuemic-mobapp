const fs = require('fs');
const path = require('path');
const {
  withAndroidManifest,
  withMainApplication,
  withDangerousMod,
  createRunOncePlugin,
  AndroidConfig,
} = require('@expo/config-plugins');

const SERVICE_CLASS = 'QueueMicPlaybackService';
const MODULE_NAME = 'QueueMicPlayback';
const EVENT_NAME = 'onQueueMicPlaybackEvent';

// Foreground service (type mediaPlayback) with the ongoing notification; also the one place that hears the
// headset being unplugged and phone calls, and reports them to JS.
const serviceSource = (pkg) => `package ${pkg}

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import com.facebook.react.ReactApplication

class ${SERVICE_CLASS} : Service() {
  private var title = ""
  private var singer = ""
  private var roomCode = ""
  private var playing = false
  private var wakeLock: PowerManager.WakeLock? = null
  private var inCall = false
  private var modeListener: AudioManager.OnModeChangedListener? = null

  private val noisyReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      if (intent.action == AudioManager.ACTION_AUDIO_BECOMING_NOISY) emit(applicationContext, "noisy")
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    createChannel()
    registerReceiver(noisyReceiver, IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY))

    // A call is the audio mode leaving NORMAL (ringing, in a call, in a VoIP call). Needs no permission, API 31+.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
      val listener = AudioManager.OnModeChangedListener { mode ->
        val nowInCall = mode != AudioManager.MODE_NORMAL
        if (nowInCall != inCall) {
          inCall = nowInCall
          emit(applicationContext, if (nowInCall) "call_started" else "call_ended")
        }
      }
      modeListener = listener
      audioManager.addOnModeChangedListener(mainExecutor, listener)
    }

    // Keeps the CPU running with the screen locked so audio, sockets and heartbeats continue
    val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
    wakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "queuemic:playback").apply { acquire() }
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_TOGGLE -> emit(applicationContext, "toggle")
      ACTION_SKIP -> emit(applicationContext, "skip")
      ACTION_STOP -> {
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
      }
      else -> {
        title = intent?.getStringExtra(EXTRA_TITLE) ?: title
        singer = intent?.getStringExtra(EXTRA_SINGER) ?: singer
        roomCode = intent?.getStringExtra(EXTRA_ROOM) ?: roomCode
        playing = intent?.getBooleanExtra(EXTRA_PLAYING, playing) ?: playing
        showForeground(buildNotification())
      }
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    try { unregisterReceiver(noisyReceiver) } catch (e: Exception) { /* not registered */ }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      modeListener?.let { (getSystemService(Context.AUDIO_SERVICE) as AudioManager).removeOnModeChangedListener(it) }
    }
    wakeLock?.let { if (it.isHeld) it.release() }
    super.onDestroy()
  }

  private fun showForeground(notification: Notification) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
    } catch (e: Exception) {
      // Android refuses a foreground start from the background in some states: playback goes on without the service
      stopSelf()
    }
  }

  private fun buildNotification(): Notification {
    val openApp = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val toggleLabel = if (playing) "Pause" else "Play"
    val toggleIcon = if (playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play

    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_media_play)
      .setContentTitle(title)
      .setContentText("$singer • Room $roomCode")
      .setContentIntent(openApp)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .addAction(toggleIcon, toggleLabel, actionIntent(ACTION_TOGGLE, 1))
      .addAction(android.R.drawable.ic_media_next, "Skip", actionIntent(ACTION_SKIP, 2))
      .build()
  }

  private fun actionIntent(action: String, requestCode: Int): PendingIntent =
    PendingIntent.getService(
      this,
      requestCode,
      Intent(this, ${SERVICE_CLASS}::class.java).setAction(action),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    )

  private fun createChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL_ID, "Karaoke playback", NotificationManager.IMPORTANCE_LOW)
    )
  }

  companion object {
    const val ACTION_TOGGLE = "${'$'}{BuildConfig.APPLICATION_ID}.PLAYBACK_TOGGLE"
    const val ACTION_SKIP = "${'$'}{BuildConfig.APPLICATION_ID}.PLAYBACK_SKIP"
    const val ACTION_STOP = "${'$'}{BuildConfig.APPLICATION_ID}.PLAYBACK_STOP"
    const val EXTRA_TITLE = "title"
    const val EXTRA_SINGER = "singer"
    const val EXTRA_ROOM = "room"
    const val EXTRA_PLAYING = "playing"
    private const val CHANNEL_ID = "queuemic_playback"
    private const val NOTIFICATION_ID = 4101

    fun emit(context: Context, event: String) {
      try {
        (context.applicationContext as? ReactApplication)?.reactHost?.currentReactContext
          ?.emitDeviceEvent("${EVENT_NAME}", event)
      } catch (e: Exception) {
        // React context not ready
      }
    }
  }
}
`;

const moduleSource = (pkg) => `package ${pkg}

import android.content.Intent
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class QueueMicPlaybackModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = NAME

  // Starts the service, or refreshes its notification when it is already running
  @ReactMethod
  fun start(title: String, singer: String, roomCode: String, isPlaying: Boolean) {
    val intent = Intent(reactContext, ${SERVICE_CLASS}::class.java)
      .putExtra(${SERVICE_CLASS}.EXTRA_TITLE, title)
      .putExtra(${SERVICE_CLASS}.EXTRA_SINGER, singer)
      .putExtra(${SERVICE_CLASS}.EXTRA_ROOM, roomCode)
      .putExtra(${SERVICE_CLASS}.EXTRA_PLAYING, isPlaying)
    try {
      ContextCompat.startForegroundService(reactContext, intent)
    } catch (e: Exception) {
      // Not allowed from the background in some states: playback goes on without the service
    }
  }

  @ReactMethod
  fun stop() {
    try {
      reactContext.startService(Intent(reactContext, ${SERVICE_CLASS}::class.java).setAction(${SERVICE_CLASS}.ACTION_STOP))
    } catch (e: Exception) {
      reactContext.stopService(Intent(reactContext, ${SERVICE_CLASS}::class.java))
    }
  }

  // JS side of DeviceEventEmitter.addListener / removeListeners
  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Int) {}

  companion object {
    const val NAME = "${MODULE_NAME}"
  }
}
`;

const packageSource = (pkg) => `package ${pkg}

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class QueueMicPlaybackPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
    if (name == QueueMicPlaybackModule.NAME) QueueMicPlaybackModule(reactContext) else null

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
      QueueMicPlaybackModule.NAME to ReactModuleInfo(
        QueueMicPlaybackModule.NAME,
        QueueMicPlaybackModule::class.java.name,
        false, // canOverrideExistingModule
        false, // needsEagerInit
        false, // isCxxModule
        false, // isTurboModule
      )
    )
  }
}
`;

function setServiceManifest(config) {
  return withAndroidManifest(config, (modConfig) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(modConfig.modResults);
    application.service = application.service ?? [];
    const declared = application.service.some((s) => s.$?.['android:name'] === `.${SERVICE_CLASS}`);
    if (!declared) {
      application.service.push({
        $: {
          'android:name': `.${SERVICE_CLASS}`,
          'android:exported': 'false',
          // Android 14 throws SecurityException at startForeground() when this type is missing
          'android:foregroundServiceType': 'mediaPlayback',
        },
      });
    }
    return modConfig;
  });
}

function setNativeSources(config) {
  return withDangerousMod(config, [
    'android',
    (modConfig) => {
      const pkg = AndroidConfig.Package.getPackage(modConfig);
      const sourceDir = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', ...pkg.split('.'));
      fs.mkdirSync(sourceDir, { recursive: true });
      fs.writeFileSync(path.join(sourceDir, `${SERVICE_CLASS}.kt`), serviceSource(pkg));
      fs.writeFileSync(path.join(sourceDir, 'QueueMicPlaybackModule.kt'), moduleSource(pkg));
      fs.writeFileSync(path.join(sourceDir, 'QueueMicPlaybackPackage.kt'), packageSource(pkg));
      return modConfig;
    },
  ]);
}

function setPackageRegistration(config) {
  return withMainApplication(config, (modConfig) => {
    let contents = modConfig.modResults.contents;
    if (!contents.includes('QueueMicPlaybackPackage()')) {
      contents = contents.replace(
        /PackageList\(this\)\.packages\.apply \{/,
        (match) => `${match}\n          add(QueueMicPlaybackPackage())`
      );
    }
    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

function withBackgroundPlayback(config) {
  config = setServiceManifest(config);
  config = setNativeSources(config);
  config = setPackageRegistration(config);
  return config;
}

module.exports = createRunOncePlugin(withBackgroundPlayback, 'withBackgroundPlayback', '1.0.0');

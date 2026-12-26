package com.trackflow.files

import android.app.Activity
import android.content.Intent
import android.os.Bundle

/**
 * What other apps' share menus open: keeps the text, brings the app to the front and is gone.
 * The app itself may still have to start, so it collects the text when it's ready. And because its
 * own activity is never started with the text, Android can't hand it the same share again later.
 */
class ShareActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val fromHistory = intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0
    if (savedInstanceState == null && !fromHistory && intent.action == Intent.ACTION_SEND) {
      received = mapOf(
        "subject" to intent.getCharSequenceExtra(Intent.EXTRA_SUBJECT)?.toString(),
        "text" to intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
      )
      onReceived?.invoke()
    }
    packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it) }
    finish()
  }

  companion object {
    private var received: Map<String, String?>? = null
    var onReceived: (() -> Unit)? = null

    fun take(): Map<String, String?>? = received.also { received = null }
  }
}

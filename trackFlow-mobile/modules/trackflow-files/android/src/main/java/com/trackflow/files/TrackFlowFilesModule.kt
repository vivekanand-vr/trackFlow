package com.trackflow.files

import android.app.Activity
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.io.FileNotFoundException
import kotlin.concurrent.thread

private const val SAVE_REQUEST = 5201
private const val SHARE_REQUEST = 5202
private const val PLACE_REQUEST = 5203
private val DOCUMENTS = DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Documents")

class ShareOptions : Record {
  @Field val mimeType: String = "application/octet-stream"
  @Field val title: String? = null
  @Field val text: String? = null
}

class EmailOptions : Record {
  @Field val to: String = ""
  @Field val subject: String = ""
  @Field val body: String = ""
  @Field val attachmentUri: String? = null
  @Field val attachmentType: String = "application/octet-stream"
  /** Open this app instead of the user's mail app, e.g. com.google.android.gm. */
  @Field val packageName: String? = null
}

/**
 * The parts of Android that turn a file inside the app into one the user owns:
 *   saveAs     "Save as" screen: Downloads, Google Drive, an SD card…
 *   share      share sheet
 *   open       the default app for that kind of file
 *   composeEmail  a draft in a mail app, with an attachment
 * and two that work without asking each time:
 *   chooseBackupPlace, writeBackup, forgetPlace  copies in a folder or file the user picked once
 *   takeShared    text that another app shared to this one
 */
class TrackFlowFilesModule : Module() {
  private class PendingSave(val source: File, val promise: Promise)

  private var pendingSave: PendingSave? = null
  private var pendingShare: Promise? = null
  private var pendingPlace: Promise? = null
  private var shareReceiver: BroadcastReceiver? = null
  private val mainHandler = Handler(Looper.getMainLooper())

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TrackFlowFiles")

    // Resolves to whether the file was saved (false: the user backed out).
    AsyncFunction("saveAs") { uri: String, name: String, mimeType: String, promise: Promise ->
      pendingSave?.promise?.resolve(false)
      pendingSave = null
      val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
        addCategory(Intent.CATEGORY_OPENABLE)
        type = mimeType
        putExtra(Intent.EXTRA_TITLE, name)
      }
      val source = localFile(uri)
      appContext.throwingActivity.startActivityForResult(intent, SAVE_REQUEST)
      pendingSave = PendingSave(source, promise)
    }

    // Resolves to whether an app was chosen (false: the share sheet was closed).
    AsyncFunction("share") { uri: String, options: ShareOptions, promise: Promise ->
      finishShare(false)
      val content = contentUri(localFile(uri))
      val send = Intent(Intent.ACTION_SEND).apply {
        type = options.mimeType
        putExtra(Intent.EXTRA_STREAM, content)
        options.title?.let { putExtra(Intent.EXTRA_SUBJECT, it) }
        options.text?.let { putExtra(Intent.EXTRA_TEXT, it) }
        clipData = ClipData.newRawUri("", content)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      val chooser = Intent.createChooser(send, options.title, listenForChoice()).apply {
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      pendingShare = promise
      try {
        appContext.throwingActivity.startActivityForResult(chooser, SHARE_REQUEST)
      } catch (e: Exception) {
        pendingShare = null
        finishShare(false)
        throw e
      }
    }

    // Ask for a folder, or (with a fileName) one file, to write backups to from now on.
    // Resolves to { uri, name }, or null when the user backed out.
    AsyncFunction("chooseBackupPlace") { fileName: String?, mimeType: String, promise: Promise ->
      pendingPlace?.resolve(null)
      pendingPlace = null
      val intent = if (fileName == null) {
        // Start in Documents: the top folder, where it opens otherwise, isn't allowed.
        Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) putExtra(DocumentsContract.EXTRA_INITIAL_URI, DOCUMENTS)
        }
      } else
        Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
          addCategory(Intent.CATEGORY_OPENABLE)
          type = mimeType
          putExtra(Intent.EXTRA_TITLE, fileName)
        }
      intent.addFlags(PLACE_FLAGS or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
      appContext.throwingActivity.startActivityForResult(intent, PLACE_REQUEST)
      pendingPlace = promise
    }

    // Copy a file into a chosen folder as prefix + date + ".json", keeping the newest `keep`.
    // Only files with exactly that kind of name are ever replaced or deleted.
    AsyncFunction("writeBackupToFolder") { folder: String, source: String, prefix: String, date: String, keep: Int ->
      BackupFolder(context.contentResolver, Uri.parse(folder), prefix).write(localFile(source), date, keep)
    }

    AsyncFunction("writeBackupToFile") { target: String, source: String ->
      copy(localFile(source), Uri.parse(target))
    }

    AsyncFunction("forgetPlace") { uri: String ->
      runCatching { context.contentResolver.releasePersistableUriPermission(Uri.parse(uri), PLACE_FLAGS) }
      Unit
    }

    Events("onShared")

    // The text another app shared, once: { subject, text } or null.
    Function("takeShared") {
      ShareActivity.take()
    }

    OnCreate { ShareActivity.onReceived = { sendEvent("onShared") } }

    // Resolves to false when no installed app can open the file.
    AsyncFunction("open") { uri: String, mimeType: String ->
      val content = contentUri(localFile(uri))
      tryStart(
        Intent(Intent.ACTION_VIEW).apply {
          setDataAndType(content, mimeType)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
      )
    }

    // Resolves to false when there is no such mail app.
    AsyncFunction("composeEmail") { options: EmailOptions ->
      val content = options.attachmentUri?.let { contentUri(localFile(it)) }
      val intent = Intent(Intent.ACTION_SEND).apply {
        // The selector limits the choice to mail apps. It can't be combined with a package, nor
        // with a type: Android would then find no app at all.
        if (options.packageName == null) {
          selector = Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:"))
        } else {
          setPackage(options.packageName)
          type = if (content != null) options.attachmentType else "text/plain"
        }
        if (options.to.isNotEmpty()) putExtra(Intent.EXTRA_EMAIL, arrayOf(options.to))
        putExtra(Intent.EXTRA_SUBJECT, options.subject)
        putExtra(Intent.EXTRA_TEXT, options.body)
        if (content != null) {
          putExtra(Intent.EXTRA_STREAM, content)
          clipData = ClipData.newRawUri("", content)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
      }
      tryStart(intent)
    }

    OnActivityResult { _, (requestCode, resultCode, data) ->
      when (requestCode) {
        SAVE_REQUEST -> {
          val save = pendingSave ?: return@OnActivityResult
          pendingSave = null
          val target = data?.data
          if (resultCode != Activity.RESULT_OK || target == null) save.promise.resolve(false)
          else copyTo(target, save)
        }
        PLACE_REQUEST -> {
          val promise = pendingPlace ?: return@OnActivityResult
          pendingPlace = null
          val place = data?.data
          if (resultCode != Activity.RESULT_OK || place == null) promise.resolve(null)
          else keepPlace(place, promise)
        }
        // The choice arrives as a broadcast, possibly just after this.
        SHARE_REQUEST -> mainHandler.postDelayed({ finishShare(false) }, 500)
      }
    }

    OnDestroy {
      ShareActivity.onReceived = null
      finishShare(false)
      pendingSave?.promise?.resolve(false)
      pendingSave = null
      pendingPlace?.resolve(null)
      pendingPlace = null
    }
  }

  private fun keepPlace(place: Uri, promise: Promise) {
    val resolver = context.contentResolver
    thread {
      try {
        resolver.takePersistableUriPermission(place, PLACE_FLAGS)
        val document = if (DocumentsContract.isTreeUri(place)) {
          DocumentsContract.buildDocumentUriUsingTree(place, DocumentsContract.getTreeDocumentId(place))
        } else place
        val name = resolver.query(document, arrayOf(Document.COLUMN_DISPLAY_NAME), null, null, null)
          ?.use { if (it.moveToFirst()) it.getString(0) else null }
        promise.resolve(mapOf("uri" to place.toString(), "name" to name))
      } catch (e: Exception) {
        promise.reject(CodedException("ERR_PLACE", "This place can't be used for backups.", e))
      }
    }
  }

  private fun copy(source: File, target: Uri) = context.contentResolver.copyFrom(source, target)

  private fun localFile(uri: String): File {
    val file = File(Uri.parse(uri).path ?: throw FileNotFoundException(uri))
    if (!file.isFile) throw FileNotFoundException("The file no longer exists.")
    return file
  }

  private fun contentUri(file: File): Uri =
    FileProvider.getUriForFile(context, "${context.packageName}.FileSystemFileProvider", file)

  private fun tryStart(intent: Intent): Boolean = try {
    appContext.throwingActivity.startActivity(intent)
    true
  } catch (_: ActivityNotFoundException) {
    false
  }

  private fun copyTo(target: Uri, save: PendingSave) {
    val resolver = context.contentResolver
    // The target can be a cloud drive, so stay off the main thread.
    thread {
      try {
        resolver.copyFrom(save.source, target)
        save.promise.resolve(true)
      } catch (e: Exception) {
        // Don't leave an empty or cut-off file that looks like a good backup.
        runCatching { DocumentsContract.deleteDocument(resolver, target) }
        save.promise.reject(CodedException("ERR_SAVE", "The file couldn't be saved there.", e))
      }
    }
  }

  private fun listenForChoice(): android.content.IntentSender {
    val action = "${context.packageName}.SHARE_TARGET_CHOSEN"
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) = finishShare(true)
    }
    ContextCompat.registerReceiver(context, receiver, IntentFilter(action), ContextCompat.RECEIVER_NOT_EXPORTED)
    shareReceiver = receiver
    // Mutable, because the system adds the chosen app to the intent.
    val mutable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    val intent = Intent(action).setPackage(context.packageName)
    return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or mutable).intentSender
  }

  private fun finishShare(chosen: Boolean) {
    shareReceiver?.let { runCatching { context.unregisterReceiver(it) } }
    shareReceiver = null
    pendingShare?.resolve(chosen)
    pendingShare = null
  }
}

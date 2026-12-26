package com.trackflow.files

import android.content.ContentResolver
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import java.io.File
import java.io.FileNotFoundException

internal const val PLACE_FLAGS = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
private const val JSON = "application/json"

internal fun ContentResolver.copyFrom(source: File, target: Uri) {
  val output = openOutputStream(target, "wt") ?: throw FileNotFoundException(target.toString())
  output.use { out -> source.inputStream().use { it.copyTo(out) } }
}

/** One backup a day in a folder the user chose, called e.g. trackflow-auto-2026-12-26.json. */
internal class BackupFolder(private val resolver: ContentResolver, private val tree: Uri, prefix: String) {
  // Android adds " (1)" when a name is taken.
  private val ours = Regex(Regex.escape(prefix) + """(\d{4}-\d{2}-\d{2})( \(\d+\))?\.json""")
  private val nameFor = { date: String -> "$prefix$date.json" }
  private val folder = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))

  private class Entry(val uri: Uri, val date: String)

  private fun backups(): List<Entry> {
    val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
    val columns = arrayOf(Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME)
    val cursor = resolver.query(children, columns, null, null, null) ?: throw FileNotFoundException(tree.toString())
    return cursor.use {
      buildList {
        while (it.moveToNext()) {
          val date = ours.matchEntire(it.getString(1) ?: "")?.groupValues?.get(1) ?: continue
          add(Entry(DocumentsContract.buildDocumentUriUsingTree(tree, it.getString(0)), date))
        }
      }
    }
  }

  // The new copy is complete before an older one goes, so there's always a good one.
  fun write(source: File, date: String, keep: Int) {
    val before = backups()
    val created = DocumentsContract.createDocument(resolver, folder, JSON, nameFor(date))
      ?: throw FileNotFoundException(tree.toString())
    try {
      resolver.copyFrom(source, created)
    } catch (e: Exception) {
      runCatching { DocumentsContract.deleteDocument(resolver, created) }
      throw e
    }
    val (today, earlier) = before.partition { it.date == date }
    val outdated = earlier.sortedByDescending { it.date }.drop(keep - 1)
    (today + outdated).forEach { runCatching { DocumentsContract.deleteDocument(resolver, it.uri) } }
    // It was called "… (1)" if there already was one from today. Harmless if this fails.
    if (today.isNotEmpty()) runCatching { DocumentsContract.renameDocument(resolver, created, nameFor(date)) }
  }
}

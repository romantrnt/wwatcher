package io.github.romantrnt.wwatcher;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

public final class UpdateProvider extends ContentProvider {
 @Override public boolean onCreate(){return true;}
 private File file(Uri uri) {
  if(uri.getPathSegments().size()!=1 || getContext()==null) throw new SecurityException("Invalid update file");
  String name=uri.getLastPathSegment();
  if(name==null || !name.matches("wwatcher-[A-Za-z0-9_-]{1,64}\\.apk"))throw new SecurityException("Invalid update filename");
  return new File(new File(getContext().getCacheDir(),Updates.DIRECTORY),name);
 }
 @Override public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException {
  if(!"r".equals(mode)) throw new SecurityException("Read-only update provider");
  return ParcelFileDescriptor.open(file(uri),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 @Override public String getType(Uri uri){file(uri);return "application/vnd.android.package-archive";}
 @Override public Cursor query(Uri uri,String[] projection,String selection,String[] args,String sort) {
  File f=file(uri);
  String[] columns=projection==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:projection;
  MatrixCursor result=new MatrixCursor(columns);
  Object[] values=new Object[columns.length];
  for(int i=0;i<columns.length;i++)if(OpenableColumns.DISPLAY_NAME.equals(columns[i]))values[i]=f.getName();else if(OpenableColumns.SIZE.equals(columns[i]))values[i]=f.length();
  result.addRow(values);return result;
 }
 @Override public Uri insert(Uri uri,ContentValues v){throw new UnsupportedOperationException();}
 @Override public int update(Uri uri,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
 @Override public int delete(Uri uri,String s,String[] a){throw new UnsupportedOperationException();}
}

package io.github.romantrnt.wwatcher;

final class UpdateDiscovery {
 static final long INTERVAL_MS=12*60*60*1000L;
 static final long DELAY_MS=15*1000L;
 private UpdateDiscovery(){}
 static boolean shouldDiscover(long last,String lastBuild,String build,long now){
  return !build.equals(lastBuild) || last<1 || last>now || now-last>=INTERVAL_MS;
 }
 // A persisted result is a label only. Install still requires a freshly verified candidate.
 static String availableHint(String found,String installed){
  if(found==null || installed==null)return "";
  int[] newer=Releases.version(found),current=Releases.version(installed);
  return newer!=null && current!=null && Releases.compare(newer,current)>0 && (current[3]!=3 || newer[3]==3)?found:"";
 }
}

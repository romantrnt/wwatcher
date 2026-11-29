#pragma once
#include <QJsonObject>
#include <QJsonArray>
#include <climits>
#include <QJsonDocument>
#include <QRegularExpression>
#include <cmath>
class RoomContract {
 QJsonObject defs;
 bool matches(const QJsonObject&r,const QJsonValue&v,int depth=0)const {
  if(depth>16)return false;
  if(r.contains("$ref")){auto ref=r["$ref"].toString();if(!QRegularExpression("^#/\\$defs/[A-Za-z]+$").match(ref).hasMatch())return false;return matches(defs[ref.mid(8)].toObject(),v,depth+1);}
  if(r.contains("oneOf")){int n=0;for(auto c:r["oneOf"].toArray())if(matches(c.toObject(),v,depth+1))++n;if(n!=1)return false;}
  if(r.contains("anyOf")){bool found=false;for(auto c:r["anyOf"].toArray())found|=matches(c.toObject(),v,depth+1);if(!found)return false;}
  if(r.contains("const")&&r["const"]!=v)return false;
  if(r.contains("enum")&&!r["enum"].toArray().contains(v))return false;
  auto type=r["type"].toString();
  if(type=="null"&&!v.isNull())return false;
  if(type=="boolean"&&!v.isBool())return false;
  if(type=="string"){if(!v.isString())return false;auto s=v.toString();if(s.size()>r["maxLength"].toInt(INT_MAX)||s.size()<r["minLength"].toInt(0))return false;if(r.contains("pattern")&&!QRegularExpression(r["pattern"].toString()).match(s).hasMatch())return false;}
  if(type=="number"||type=="integer"){if(!v.isDouble())return false;double n=v.toDouble();if(!std::isfinite(n)||(type=="integer"&&(n!=std::trunc(n)||std::abs(n)>9007199254740991.0)))return false;if(r.contains("minimum")&&n<r["minimum"].toDouble())return false;if(r.contains("maximum")&&n>r["maximum"].toDouble())return false;}
  if(type=="array"){if(!v.isArray())return false;auto a=v.toArray();if(a.size()>r["maxItems"].toInt(INT_MAX))return false;for(auto x:a)if(!matches(r["items"].toObject(),x,depth+1))return false;}
  if(type=="object"){if(!v.isObject())return false;auto o=v.toObject(),properties=r["properties"].toObject();if(o.size()<r["minProperties"].toInt())return false;for(auto key:r["required"].toArray())if(!o.contains(key.toString()))return false;for(auto it=o.begin();it!=o.end();++it){if(!properties.contains(it.key())){if(r["additionalProperties"].isBool()&&!r["additionalProperties"].toBool())return false;}else if(!matches(properties[it.key()].toObject(),it.value(),depth+1))return false;}}
  return true;
 }
public:
 explicit RoomContract(const QByteArray&schema):defs(QJsonDocument::fromJson(schema).object()["$defs"].toObject()){}
 bool valid(const QString&kind,const QJsonObject&o)const {return defs.contains(kind)&&QJsonDocument(o).toJson(QJsonDocument::Compact).size()<=(kind=="snapshot"?524288:32768)&&matches(defs[kind].toObject(),o);}
 QJsonObject parse(const QString&kind,const QByteArray&raw)const {if(raw.size()>524288)return {};int depth=0;bool quoted=false,escaped=false;for(char c:raw){if(quoted){if(escaped)escaped=false;else if(c=='\\')escaped=true;else if(c=='"')quoted=false;}else if(c=='"')quoted=true;else if(c=='{'||c=='['){if(++depth>20)return {};}else if(c=='}'||c==']'){if(--depth<0)return {};}}if(quoted||depth)return {};auto d=QJsonDocument::fromJson(raw);return d.isObject()&&valid(kind,d.object())?d.object():QJsonObject{};}
};

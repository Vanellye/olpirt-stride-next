#include <jni.h>
#include <stdint.h>
#include <map>
#include <memory>
#include <mutex>
#include <string>
#include <vector>
#include "canis/durable_memory.h"

namespace {
JavaVM* g_vm = 0;
std::mutex g_mutex;
std::map<jlong, std::shared_ptr<struct Holder> > g_stores;

std::string from_jstring(JNIEnv* env, jstring value) {
    if (!value) return std::string();
    const char* chars = env->GetStringUTFChars(value, 0);
    if (!chars) return std::string();
    std::string out(chars);
    env->ReleaseStringUTFChars(value, chars);
    return out;
}
std::vector<unsigned char> from_jbytes(JNIEnv* env, jbyteArray value) {
    std::vector<unsigned char> out;
    if (!value) return out;
    jsize n = env->GetArrayLength(value);
    out.resize((size_t)n);
    if (n) env->GetByteArrayRegion(value, 0, n, reinterpret_cast<jbyte*>(&out[0]));
    return out;
}
jbyteArray to_jbytes(JNIEnv* env, const std::vector<unsigned char>& bytes) {
    jbyteArray out = env->NewByteArray((jsize)bytes.size());
    if (out && !bytes.empty()) env->SetByteArrayRegion(out, 0, (jsize)bytes.size(),
        reinterpret_cast<const jbyte*>(&bytes[0]));
    return out;
}
std::string hex(const std::string& value) {
    static const char* digits = "0123456789abcdef";
    std::string out; out.reserve(value.size() * 2);
    for (size_t i=0;i<value.size();++i) {
        unsigned char c=(unsigned char)value[i];
        out.push_back(digits[c >> 4]); out.push_back(digits[c & 15]);
    }
    return out;
}
std::string hex_u64(unsigned long long v) {
    static const char* digits = "0123456789abcdef";
    char b[17]; b[16]=0;
    for(int i=15;i>=0;--i){b[i]=digits[v&15];v>>=4;}
    return std::string(b);
}
bool clear_exception(JNIEnv* env) {
    if (!env->ExceptionCheck()) return false;
    env->ExceptionClear();
    return true;
}

class JavaKeys : public canis::memory::AeadKeyProvider {
public:
    JavaKeys(JNIEnv* env, jobject object) : object_(env->NewGlobalRef(object)) {
        jclass c=env->GetObjectClass(object);
        seal_=env->GetMethodID(c,"seal","(Ljava/lang/String;[B[B)[B");
        open_=env->GetMethodID(c,"open","(Ljava/lang/String;[B[B)[B");
        destroy_=env->GetMethodID(c,"destroyScopeKey","(Ljava/lang/String;)Z");
        env->DeleteLocalRef(c);
    }
    ~JavaKeys() { JNIEnv* e=0; if(g_vm && g_vm->GetEnv((void**)&e,JNI_VERSION_1_6)==JNI_OK && object_) e->DeleteGlobalRef(object_); }
    bool valid() const { return object_ && seal_ && open_ && destroy_; }
    bool seal(const std::string& scope,const canis::memory::Bytes& plain,const canis::memory::Bytes& aad,canis::memory::Bytes* out) {
        if(!out || !valid()) return false;
        JNIEnv* e=env(); if(!e) return false;
        jstring s=e->NewStringUTF(scope.c_str()); jbyteArray p=to_jbytes(e,plain), a=to_jbytes(e,aad);
        jbyteArray result=(jbyteArray)e->CallObjectMethod(object_,seal_,s,p,a);
        bool bad=clear_exception(e); if(!result || bad){if(s)e->DeleteLocalRef(s);if(p)e->DeleteLocalRef(p);if(a)e->DeleteLocalRef(a);return false;}
        *out=from_jbytes(e,result); e->DeleteLocalRef(result);e->DeleteLocalRef(s);e->DeleteLocalRef(p);e->DeleteLocalRef(a);
        return !out->empty();
    }
    bool open(const std::string& scope,const canis::memory::Bytes& cipher,const canis::memory::Bytes& aad,canis::memory::Bytes* out) {
        if(!out || !valid()) return false;
        JNIEnv* e=env(); if(!e) return false;
        jstring s=e->NewStringUTF(scope.c_str()); jbyteArray c=to_jbytes(e,cipher), a=to_jbytes(e,aad);
        jbyteArray result=(jbyteArray)e->CallObjectMethod(object_,open_,s,c,a);
        bool bad=clear_exception(e); if(!result || bad){if(s)e->DeleteLocalRef(s);if(c)e->DeleteLocalRef(c);if(a)e->DeleteLocalRef(a);return false;}
        *out=from_jbytes(e,result); e->DeleteLocalRef(result);e->DeleteLocalRef(s);e->DeleteLocalRef(c);e->DeleteLocalRef(a);
        return true;
    }
    bool destroy_scope_key(const std::string& scope) {
        if(!valid()) return false; JNIEnv* e=env(); if(!e) return false;
        jstring s=e->NewStringUTF(scope.c_str()); jboolean ok=e->CallBooleanMethod(object_,destroy_,s);
        bool bad=clear_exception(e);e->DeleteLocalRef(s);return ok==JNI_TRUE && !bad;
    }
private:
    jobject object_; jmethodID seal_,open_,destroy_;
    JNIEnv* env() { JNIEnv* e=0; return g_vm && g_vm->GetEnv((void**)&e,JNI_VERSION_1_6)==JNI_OK ? e : 0; }
};
class JavaConsent : public canis::memory::ConsentProvider {
public:
    JavaConsent(JNIEnv* env,jobject object):object_(env->NewGlobalRef(object)) {
        jclass c=env->GetObjectClass(object); granted_=env->GetMethodID(c,"isGranted","(Ljava/lang/String;)Z");env->DeleteLocalRef(c);
    }
    ~JavaConsent(){JNIEnv*e=0;if(g_vm&&g_vm->GetEnv((void**)&e,JNI_VERSION_1_6)==JNI_OK&&object_)e->DeleteGlobalRef(object_);}
    bool valid()const{return object_&&granted_;}
    bool granted(const std::string& scope)const {
        if(!valid())return false;JNIEnv*e=0;if(!g_vm||g_vm->GetEnv((void**)&e,JNI_VERSION_1_6)!=JNI_OK)return false;
        jstring s=e->NewStringUTF(scope.c_str());jboolean v=e->CallBooleanMethod(object_,granted_,s);
        bool bad=clear_exception(e);e->DeleteLocalRef(s);return v==JNI_TRUE&&!bad;
    }
private:jobject object_;jmethodID granted_;
};
struct Holder {
    std::unique_ptr<JavaKeys> keys;
    std::unique_ptr<JavaConsent> consent;
    std::unique_ptr<canis::memory::PosixJournalBackend> journal;
    std::unique_ptr<canis::memory::EncryptedMemoryStore> store;
};
std::shared_ptr<Holder> get_store(jlong handle) {
    std::lock_guard<std::mutex> lock(g_mutex);
    std::map<jlong,std::shared_ptr<Holder> >::iterator i=g_stores.find(handle);
    return i==g_stores.end()?std::shared_ptr<Holder>():i->second;
}
}

extern "C" JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void*) { g_vm=vm; return JNI_VERSION_1_6; }

extern "C" JNIEXPORT jlong JNICALL
Java_app_buddy_assistant_canis_CanisNativeMemory_nativeCreateStore(JNIEnv* env,jclass,jstring path,jobject keys,jobject consent) {
    if(!path||!keys||!consent)return 0;
    std::shared_ptr<Holder> h(new Holder());
    h->keys.reset(new JavaKeys(env,keys)); h->consent.reset(new JavaConsent(env,consent));
    if(!h->keys->valid()||!h->consent->valid())return 0;
    h->journal.reset(new canis::memory::PosixJournalBackend(from_jstring(env,path)));
    h->store.reset(new canis::memory::EncryptedMemoryStore(h->journal.get(),h->keys.get(),h->consent.get()));
    jlong handle=(jlong)(intptr_t)h.get();
    std::lock_guard<std::mutex> lock(g_mutex);g_stores[handle]=h;return handle;
}
extern "C" JNIEXPORT jboolean JNICALL
Java_app_buddy_assistant_canis_CanisNativeMemory_nativeAppend(JNIEnv* env,jclass,jlong handle,jstring scope,jstring conversation,jstring actor,jstring payload) {
    std::shared_ptr<Holder> h=get_store(handle);if(!h||!scope||!conversation||!actor||!payload)return JNI_FALSE;
    return h->store->append(from_jstring(env,scope),from_jstring(env,conversation),from_jstring(env,actor),from_jstring(env,payload))?JNI_TRUE:JNI_FALSE;
}
extern "C" JNIEXPORT jobjectArray JNICALL
Java_app_buddy_assistant_canis_CanisNativeMemory_nativeReadScope(JNIEnv* env,jclass,jlong handle,jstring scope) {
    std::shared_ptr<Holder> h=get_store(handle);if(!h||!scope)return 0;
    std::vector<canis::memory::Record> records;
    if(!h->store->read_scope(from_jstring(env,scope),&records))return 0;
    jclass stringClass=env->FindClass("java/lang/String");
    jobjectArray result=env->NewObjectArray((jsize)records.size(),stringClass,0);
    for(size_t i=0;i<records.size();++i){
        std::string row=hex(records[i].scope)+"|"+hex(records[i].conversation_id)+"|"+hex(records[i].actor)+"|"+hex(records[i].payload)+"|"+hex_u64(records[i].sequence);
        jstring value=env->NewStringUTF(row.c_str());env->SetObjectArrayElement(result,(jsize)i,value);env->DeleteLocalRef(value);
    }
    env->DeleteLocalRef(stringClass);return result;
}
extern "C" JNIEXPORT jboolean JNICALL
Java_app_buddy_assistant_canis_CanisNativeMemory_nativeEraseScope(JNIEnv* env,jclass,jlong handle,jstring scope) {
    std::shared_ptr<Holder> h=get_store(handle);if(!h||!scope)return JNI_FALSE;
    return h->store->erase_scope(from_jstring(env,scope))?JNI_TRUE:JNI_FALSE;
}
extern "C" JNIEXPORT void JNICALL
Java_app_buddy_assistant_canis_CanisNativeMemory_nativeDestroyStore(JNIEnv*,jclass,jlong handle) {
    std::lock_guard<std::mutex> lock(g_mutex);g_stores.erase(handle);
}

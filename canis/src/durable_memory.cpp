#include "canis/durable_memory.h"
#include <cerrno>
#include <cstring>
#include <mutex>
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>
namespace canis { namespace memory {
namespace {
const unsigned char MAGIC[4]={'C','M','J','1'};const std::size_t MAX_FRAME=2u*1024u*1024u;
void p16(Bytes*b,unsigned int v){b->push_back((unsigned char)v);b->push_back((unsigned char)(v>>8));}
void p32(Bytes*b,unsigned long v){for(int i=0;i<4;++i)b->push_back((unsigned char)(v>>(8*i)));}
void p64(Bytes*b,unsigned long long v){for(int i=0;i<8;++i)b->push_back((unsigned char)(v>>(8*i)));}
bool g16(const Bytes&b,std::size_t*p,unsigned int*v){if(*p+2>b.size())return false;*v=b[*p]|((unsigned int)b[*p+1]<<8);*p+=2;return true;}
bool g32(const Bytes&b,std::size_t*p,unsigned long*v){if(*p+4>b.size())return false;*v=0;for(int i=0;i<4;++i)*v|=((unsigned long)b[*p+i])<<(8*i);*p+=4;return true;}
bool g64(const Bytes&b,std::size_t*p,unsigned long long*v){if(*p+8>b.size())return false;*v=0;for(int i=0;i<8;++i)*v|=((unsigned long long)b[*p+i])<<(8*i);*p+=8;return true;}
void ps(Bytes*b,const std::string&s){p32(b,(unsigned long)s.size());b->insert(b->end(),s.begin(),s.end());}
bool gs(const Bytes&b,std::size_t*p,std::string*s){unsigned long n;if(!g32(b,p,&n)||n>MAX_FRAME||*p+n>b.size())return false;s->assign((const char*)&b[*p],n);*p+=n;return true;}
bool write_all(int fd,const unsigned char*p,std::size_t n){while(n){ssize_t w=::write(fd,p,n);if(w<0){if(errno==EINTR)continue;return false;}p+=w;n-=(std::size_t)w;}return true;}
bool read_fd(int fd,Bytes*b){unsigned char t[8192];for(;;){ssize_t n=::read(fd,t,sizeof(t));if(n==0)return true;if(n<0){if(errno==EINTR)continue;return false;}if(b->size()+(std::size_t)n>64u*1024u*1024u)return false;b->insert(b->end(),t,t+n);}}
bool pack(const std::vector<Bytes>&f,Bytes*out){out->clear();for(std::size_t i=0;i<f.size();++i){if(f[i].empty()||f[i].size()>MAX_FRAME)return false;p32(out,(unsigned long)f[i].size());out->insert(out->end(),f[i].begin(),f[i].end());}return true;}
}
PosixJournalBackend::PosixJournalBackend(const std::string&p):path_(p){}
bool PosixJournalBackend::read_all(std::vector<Bytes>*f){if(!f)return false;f->clear();int fd=::open(path_.c_str(),O_RDONLY|O_CLOEXEC);if(fd<0)return errno==ENOENT;Bytes b;if(!read_fd(fd,&b)){::close(fd);return false;}::close(fd);std::size_t p=0;while(p<b.size()){unsigned long n;if(!g32(b,&p,&n)||!n||n>MAX_FRAME||p+n>b.size())return false;f->push_back(Bytes(b.begin()+p,b.begin()+p+n));p+=n;}return true;}
bool PosixJournalBackend::append(const Bytes&f){if(f.empty()||f.size()>MAX_FRAME)return false;int fd=::open(path_.c_str(),O_WRONLY|O_CREAT|O_APPEND|O_CLOEXEC,0600);if(fd<0)return false;::fchmod(fd,S_IRUSR|S_IWUSR);Bytes h;p32(&h,(unsigned long)f.size());bool ok=write_all(fd,&h[0],h.size())&&write_all(fd,&f[0],f.size())&&::fsync(fd)==0;::close(fd);return ok;}
bool PosixJournalBackend::replace_all(const std::vector<Bytes>&f){Bytes b;if(!pack(f,&b))return false;std::string tmp=path_+".tmp";int fd=::open(tmp.c_str(),O_WRONLY|O_CREAT|O_TRUNC|O_CLOEXEC,0600);if(fd<0)return false;::fchmod(fd,S_IRUSR|S_IWUSR);bool ok=b.empty()||write_all(fd,&b[0],b.size());if(ok)ok=::fsync(fd)==0;::close(fd);if(!ok){::unlink(tmp.c_str());return false;}if(::rename(tmp.c_str(),path_.c_str())!=0){::unlink(tmp.c_str());return false;}std::string dir=".";std::size_t s=path_.find_last_of('/');if(s!=std::string::npos)dir=s?path_.substr(0,s):"/";int d=::open(dir.c_str(),O_RDONLY|O_CLOEXEC);if(d>=0){::fsync(d);::close(d);}return true;}
EncryptedMemoryStore::EncryptedMemoryStore(JournalBackend*j,AeadKeyProvider*k,const ConsentProvider*c):journal_(j),keys_(k),consent_(c){}
bool EncryptedMemoryStore::encode_record(const Record&r,Bytes*p){if(!p||r.scope.empty()||r.scope.size()>256||r.conversation_id.size()>1024||r.actor.size()>256||r.payload.size()>1024*1024)return false;p->clear();ps(p,r.conversation_id);ps(p,r.actor);ps(p,r.payload);return true;}
bool EncryptedMemoryStore::decode_frame(const Bytes&f,Record*r,Bytes*a){if(!r||!a||f.size()<20||std::memcmp(&f[0],MAGIC,4)!=0)return false;std::size_t p=4;unsigned int v,n;unsigned long long seq;unsigned long clen;if(!g16(f,&p,&v)||v!=1||!g64(f,&p,&seq)||!seq||!g16(f,&p,&n)||!n||n>256||p+n>f.size())return false;r->sequence=seq;r->scope.assign((const char*)&f[p],n);p+=n;if(!g32(f,&p,&clen)||!clen||clen>MAX_FRAME||p+clen!=f.size())return false;a->assign(f.begin(),f.begin()+p-4);return true;}
bool EncryptedMemoryStore::append(const std::string&s,const std::string&c,const std::string&actor,const std::string&payload){std::lock_guard<std::mutex> lock(mutex_);if(!journal_||!keys_||!consent_||!consent_->granted(s)||s.empty())return false;std::vector<Bytes>fs;if(!journal_->read_all(&fs))return false;unsigned long long seq=0;for(std::size_t i=0;i<fs.size();++i){Record x;Bytes a;if(!decode_frame(fs[i],&x,&a))return false;if(x.sequence>seq)seq=x.sequence;}Record r={s,c,actor,payload,seq+1};Bytes plain,cipher,frame;if(!encode_record(r,&plain))return false;frame.insert(frame.end(),MAGIC,MAGIC+4);p16(&frame,1);p64(&frame,r.sequence);p16(&frame,(unsigned int)s.size());frame.insert(frame.end(),s.begin(),s.end());Bytes aad=frame;if(!keys_->seal(s,plain,aad,&cipher)||cipher.empty()||cipher.size()>MAX_FRAME)return false;p32(&frame,(unsigned long)cipher.size());frame.insert(frame.end(),cipher.begin(),cipher.end());return journal_->append(frame);}
bool EncryptedMemoryStore::read_scope(const std::string&s,std::vector<Record>*out){std::lock_guard<std::mutex> lock(mutex_);if(!journal_||!keys_||!out||s.empty())return false;out->clear();std::vector<Bytes>fs;if(!journal_->read_all(&fs))return false;for(std::size_t i=0;i<fs.size();++i){Record r;Bytes aad;if(!decode_frame(fs[i],&r,&aad))return false;if(r.scope!=s)continue;std::size_t p=4+2+8+2+r.scope.size();unsigned long n;if(!g32(fs[i],&p,&n))return false;Bytes cipher(fs[i].begin()+p,fs[i].end()),plain;if(!keys_->open(s,cipher,aad,&plain))return false;std::size_t q=0;if(!gs(plain,&q,&r.conversation_id)||!gs(plain,&q,&r.actor)||!gs(plain,&q,&r.payload)||q!=plain.size())return false;out->push_back(r);}return true;}
bool EncryptedMemoryStore::erase_scope(const std::string&s){std::lock_guard<std::mutex> lock(mutex_);if(!journal_||!keys_||s.empty())return false;std::vector<Bytes>fs,keep;if(!journal_->read_all(&fs))return false;for(std::size_t i=0;i<fs.size();++i){Record r;Bytes a;if(!decode_frame(fs[i],&r,&a))return false;if(r.scope!=s)keep.push_back(fs[i]);}if(!journal_->replace_all(keep))return false;return keys_->destroy_scope_key(s);}
} }

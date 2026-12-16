import {execFileSync} from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const bt=process.env.BUILD_TOOLS,jar=process.env.ANDROID_JAR,jdk=process.env.JAVA_HOME,ks=process.env.REVIEW_KEYSTORE
if(!bt||!jar||!jdk||!ks||!process.env.REVIEW_PASSWORD)throw Error('Set BUILD_TOOLS, ANDROID_JAR, JAVA_HOME, REVIEW_KEYSTORE, REVIEW_PASSWORD')
const web=path.join(root,'docs')
const version=JSON.parse(fs.readFileSync(path.join(web,'version.json'))).version
const dst=path.resolve(process.argv[2]||path.join(root,'build'))
fs.mkdirSync(dst,{recursive:true})
const tmp=fs.mkdtempSync(path.join(dst,'.build-'))
const run=(cmd,...args)=>execFileSync(cmd,args,{cwd:tmp,stdio:'inherit'})
const java=(...a)=>run(path.join(jdk,'bin/java.exe'),...a)
const tool=(name,...a)=>run(path.join(bt,name+'.exe'),...a)
const src=path.join(root,'android')
const apk=path.join(dst,'Laity-Review-'+version+'.apk')
fs.mkdirSync(path.join(tmp,'res/drawable-nodpi'),{recursive:true})
fs.mkdirSync(path.join(tmp,'classes'))
fs.copyFileSync(path.join(web,'icon-192.png'),path.join(tmp,'res/drawable-nodpi/icon.png'))
tool('aapt2','compile','--dir','res','-o','res.zip')
tool('aapt2','link','-o','base.apk','-I',jar,'--manifest',path.join(src,'AndroidManifest.xml'),'res.zip')
run(path.join(jdk,'bin/javac.exe'),'-encoding','UTF-8','-source','8','-target','8','-bootclasspath',jar,'-d','classes',path.join(src,'ReviewActivity.java'))
run(path.join(jdk,'bin/jar.exe'),'cf','classes.jar','-C','classes','.')
java('-cp',path.join(bt,'lib/d8.jar'),'com.android.tools.r8.D8','--min-api','26','--lib',jar,'--output','.','classes.jar')
// Use jar for nested assets so Windows creates portable forward-slash entries.
fs.cpSync(web,path.join(tmp,'assets'),{recursive:true})
run(path.join(jdk,'bin/jar.exe'),'uf','base.apk','classes.dex','assets')
tool('zipalign','-f','4','base.apk','aligned.apk')
const signer=(...a)=>java('-jar',path.join(bt,'lib/apksigner.jar'),...a)
signer('sign','--ks',ks,'--ks-key-alias','laity','--ks-pass','env:REVIEW_PASSWORD','--v4-signing-enabled','false','--out',apk,'aligned.apk')
signer('verify','--verbose','--print-certs',apk)
tool('zipalign','-c','4',apk)
console.log(apk)

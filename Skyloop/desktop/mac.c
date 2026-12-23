// Cocoa + WebKit through the public Objective-C runtime. Built for both macOS architectures.
#include <dlfcn.h>
#include <stdlib.h>
typedef void *Id;
typedef unsigned long U;
typedef struct { double x,y,w,h; } Rect;
static Id (*cls)(const char*), (*sel)(const char*);
static void *msg;
#define call(o,s) ((Id(*)(Id,Id))msg)(o,sel(s))
#define one(o,s,v) ((Id(*)(Id,Id,Id))msg)(o,sel(s),(Id)(v))
#define set(o,s,v) ((void(*)(Id,Id,Id))msg)(o,sel(s),(Id)(v))
#define flag(o,s,v) ((void(*)(Id,Id,signed char))msg)(o,sel(s),v)
#define str(t) one(cls("NSString"),"stringWithUTF8String:",t)
#define alloc(t) call(cls(t),"alloc")
static signed char closeLast(Id delegate,Id selector,Id app){return 1;}
int main(void){
 void *objc=dlopen("/usr/lib/libobjc.A.dylib",RTLD_NOW);
 if(!objc||!dlopen("/System/Library/Frameworks/AppKit.framework/AppKit",RTLD_NOW)||!dlopen("/System/Library/Frameworks/WebKit.framework/WebKit",RTLD_NOW))return 1;
 cls=dlsym(objc,"objc_getClass");sel=dlsym(objc,"sel_registerName");msg=dlsym(objc,"objc_msgSend");
 Id pool=call(alloc("NSAutoreleasePool"),"init");
 Id app=call(cls("NSApplication"),"sharedApplication");
 ((signed char(*)(Id,Id,long))msg)(app,sel("setActivationPolicy:"),0);
 Id (*pair)(Id,const char*,U)=dlsym(objc,"objc_allocateClassPair");
 signed char (*method)(Id,Id,void*,const char*)=dlsym(objc,"class_addMethod");
 void (*reg)(Id)=dlsym(objc,"objc_registerClassPair");
 Id delegate=pair(cls("NSObject"),"SkyloopDelegate",0);
 method(delegate,sel("applicationShouldTerminateAfterLastWindowClosed:"),closeLast,"c@:@");reg(delegate);
 set(app,"setDelegate:",call(delegate,"new"));
 Id menu=call(cls("NSMenu"),"new"),item=call(cls("NSMenuItem"),"new"),sub=call(cls("NSMenu"),"new");
 set(menu,"addItem:",item);set(item,"setSubmenu:",sub);
 ((Id(*)(Id,Id,Id,Id,Id))msg)(sub,sel("addItemWithTitle:action:keyEquivalent:"),str("退出跃环疾驰"),sel("terminate:"),str("q"));
 set(app,"setMainMenu:",menu);
 Rect rect={0,0,1080,680};
 Id win=((Id(*)(Id,Id,Rect,U,U,signed char))msg)(alloc("NSWindow"),sel("initWithContentRect:styleMask:backing:defer:"),rect,15,2,0);
 set(win,"setTitle:",str("跃环疾驰 · Skyloop"));
 Id conf=call(cls("WKWebViewConfiguration"),"new");
 Id view=((Id(*)(Id,Id,Rect,Id))msg)(alloc("WKWebView"),sel("initWithFrame:configuration:"),rect,conf);
 set(win,"setContentView:",view);
 Id resources=call(call(cls("NSBundle"),"mainBundle"),"resourceURL");
 Id url=one(resources,"URLByAppendingPathComponent:",str("Skyloop.html"));
 if(!view||!url)return 2;
 ((Id(*)(Id,Id,Id,Id))msg)(view,sel("loadFileURL:allowingReadAccessToURL:"),url,resources);
 call(win,"center");set(win,"makeKeyAndOrderFront:",0);one(win,"makeFirstResponder:",view);flag(app,"activateIgnoringOtherApps:",1);
 call(app,"run");call(pool,"drain");return 0;
}

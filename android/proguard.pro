# R8 only leaves out what nothing uses: most of what comes along with the coach's library (Guava, AppCompat, Kotlin's
# extras). Nothing is renamed or rewritten, so names looked up while running still match and a crash report still reads.
-dontobfuscate
-dontoptimize

# The app itself, whole: the page calls AndroidBridge's methods by name, Android starts the classes in the manifest by name
-keep class app.hundreddayshard.** { *; }
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable

# The coach's own library, whole, since only a phone with Gemini Nano can try it
-keep class com.google.mlkit.** { *; }
-keep class com.google.android.gms.internal.mlkit_** { *; }

# Started by the names in the manifest's <meta-data>
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
-keep class com.google.android.datatransport.cct.CctBackendFactory { *; }

# Only used while compiling
-dontwarn org.checkerframework.**
-dontwarn com.google.errorprone.annotations.**
-dontwarn com.google.j2objc.annotations.**
-dontwarn javax.annotation.**
-dontwarn sun.misc.Unsafe

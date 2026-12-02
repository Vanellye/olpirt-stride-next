plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "org.olpirt.canis.demo"
    compileSdk = 35

    defaultConfig {
        applicationId = "org.olpirt.canis.demo"
        minSdk = 21
        targetSdk = 28
        versionCode = 1
        versionName = "0.1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    sourceSets["main"].jniLibs.srcDir("src/main/jniLibs")
    sourceSets["main"].java.srcDir("../../android/src/main/java")
}

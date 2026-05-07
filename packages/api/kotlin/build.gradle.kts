/*
 * Minimal Gradle build for the FlowDocument Kotlin bindings.
 *
 * This module exists primarily as a compile-check sentinel: a CI run of
 * `./gradlew :api-kotlin:compileKotlin :api-kotlin:test` validates that
 * the hand-mapped data classes still compile and round-trip cleanly
 * against the JVM `kotlinx-serialization-json` runtime.
 *
 * Server teams typically vendor `src/main/kotlin/...` into their own
 * Gradle project rather than depend on this module directly. If you
 * want a published artifact, configure `maven-publish` here and push
 * to your registry.
 *
 * Pinned versions (the `flow-fetch` TypeScript client expects the wire
 * shape these versions produce):
 *   Kotlin                       — 2.3.0
 *   Ktor                         — 3.4.0  (consumer-side)
 *   kotlinx-serialization-json   — 1.9.0
 */

plugins {
    kotlin("jvm") version "2.3.0"
    kotlin("plugin.serialization") version "2.3.0"
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.9.0")

    testImplementation(kotlin("test"))
    testImplementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.9.0")
}

kotlin {
    jvmToolchain(21)
}

tasks.test {
    useJUnitPlatform()
}

#!/usr/bin/env python3
"""Which version last changed the Android side: "native" and "sum" in android/VERSION (Page.java goes by it).

A version that only changes the page is taken in by the phones without an install. That's only right when the page works with the
Android side that's already on them, so "native" is the oldest installed version (its code) a page is made for.
  native.py          says whether the Android side is still the one "sum" stands for; build.sh refuses to build when it isn't
  native.py new      the Android side changed: this version (code) installs the old way
  native.py same     it changed in a way no page can notice (a comment): phones may still take the page alone
"""
import hashlib
import os
import re
import sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def total():
    h = hashlib.sha256()
    files = ["AndroidManifest.xml", "build.gradle", "gradle.properties", "proguard.pro", "settings.gradle"]
    for d in ("src", "res", "gradle"):
        for at, _, names in os.walk(os.path.join(root, "android", d)):
            files += [os.path.relpath(os.path.join(at, n), os.path.join(root, "android")) for n in names]
    for f in sorted(files):
        h.update(f.encode() + b"\0" + open(os.path.join(root, "android", f), "rb").read() + b"\0")
    return h.hexdigest()[:16]


def version():
    return dict(re.findall(r"^(\w+)=(.+)$", open(root + "/android/VERSION").read(), re.M))


if __name__ == "__main__":
    v, now, do = version(), total(), sys.argv[1] if len(sys.argv) > 1 else ""
    if do in ("new", "same"):
        if do == "new":
            v["native"] = v["code"]
        v["sum"] = now
        open(root + "/android/VERSION", "w").write("".join(k + "=" + v[k] + "\n" for k in ("code", "name", "native", "sum")))
        print("native=" + v["native"], "sum=" + now)
    elif v.get("sum") != now or not v.get("native", "").isdigit() or int(v["native"]) > int(v["code"]):
        print("The Android side isn't the one android/VERSION knows. Bump code and name, then: tools/native.py new "
              "(or same, if no page could notice)", file=sys.stderr)
        sys.exit(1)
    else:
        print("ok, the Android side is the one of", v["native"])

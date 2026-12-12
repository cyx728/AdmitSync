"use strict";

const homeAbout = new URL("../index.html", location.href);
homeAbout.hash = "about";
homeAbout.searchParams.set("lang", document.documentElement.lang);
location.replace(homeAbout.href);

import sharp from "sharp";

await sharp("app-icon.svg").resize(1024, 1024).png().toFile("app-icon.png");
console.log("wrote app-icon.png");

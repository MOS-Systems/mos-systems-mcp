// Plesk / Phusion Passenger startup file ("Application Startup File": app.js).
// Passenger sets PORT. The built server lives in dist/ (run `npm run build` first).
process.env.MOS_TRANSPORT ??= "http";
await import("./dist/index.js");

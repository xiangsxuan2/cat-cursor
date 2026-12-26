using QRCoder;
using System.Net;

var ip = IPAddress.Parse(args.Single());
var root = Path.GetFullPath("dist/wwwroot");
if (!File.Exists(Path.Combine(root, "index.html"))) throw new Exception("Publish Game first");
var url = $"http://{ip}:5187/";
var builder = WebApplication.CreateBuilder(new WebApplicationOptions { WebRootPath = root });
builder.WebHost.UseUrls(url);
var app = builder.Build();
app.UseDefaultFiles();
// The preview directory is republished in place, often while phones stay connected.
app.UseStaticFiles(new StaticFileOptions {
    OnPrepareResponse = context => context.Context.Response.Headers.CacheControl = "no-store"
});
app.Lifetime.ApplicationStarted.Register(() => {
    File.WriteAllBytes("join.png", PngByteQRCodeHelper.GetQRCode(url, QRCodeGenerator.ECCLevel.M, 10));
    Console.WriteLine($"Mobile preview: {url}  QR: join.png");
});
app.Run();

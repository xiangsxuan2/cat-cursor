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
app.UseStaticFiles();
app.Lifetime.ApplicationStarted.Register(() => {
    File.WriteAllBytes("join.png", PngByteQRCodeHelper.GetQRCode(url, QRCodeGenerator.ECCLevel.M, 10));
    Console.WriteLine($"Mobile preview: {url}  QR: join.png");
});
app.Run();

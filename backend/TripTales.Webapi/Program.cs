using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Triptales.Webapi.Services;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Triptales.Repository;
using Triptales.Webapi.Infrastructure;
using Microsoft.Extensions.FileProviders;
using System;
using System.Collections.Generic;
using System.IO;
using System.Globalization;
using System.Linq;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

var cultureInfo = new CultureInfo("de-AT");
cultureInfo.DateTimeFormat.ShortDatePattern = "yyyy.MM.dd";
cultureInfo.DateTimeFormat.DateSeparator = ".";

CultureInfo.DefaultThreadCurrentCulture = cultureInfo;
CultureInfo.DefaultThreadCurrentUICulture = cultureInfo;

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Paste the JWT returned by /api/User/login."
    });
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            new List<string>()
        }
    });
});
builder.Services.AddControllers();
var postgres = builder.Configuration.GetConnectionString("Postgres");
var sqlite = builder.Configuration.GetConnectionString("Sqlite");
if (string.IsNullOrEmpty(postgres) && string.IsNullOrEmpty(sqlite))
    throw new InvalidOperationException("Neither ConnectionStrings:Postgres nor ConnectionStrings:Sqlite is configured.");
builder.Services.AddDbContext<TripTalesContext>(opt =>
{
    // Split queries avoid the cartesian explosion of several collection Includes (posts, comments, likes).
    if (!string.IsNullOrEmpty(postgres))
        opt.UseNpgsql(postgres, o => o.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery));
    else
        opt.UseSqlite(sqlite, o => o.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery));
});
builder.Services.Configure<CleanupService.CleanupOptions>(builder.Configuration.GetSection("Cleanup"));
builder.Services.AddHostedService<CleanupService>();
builder.Services.AddTransient<UserService>();
builder.Services.AddTransient<UserRepository>();
builder.Services.AddTransient<PostRepository>();
builder.Services.AddTransient<CommentRepository>();
builder.Services.AddTransient<NotificationRepository>();
builder.Services.AddTransient<JwtTokenService>();
builder.Services.AddTransient<ModelConversions>();
builder.Services.AddTransient<IFileService, LocalFileService>();
builder.Services.AddCors(options =>
{
    options.AddPolicy(
        "AllowDevServer",
        builder =>
            builder
                .SetIsOriginAllowed(origin => new System.Uri(origin).IsLoopback)
                .AllowAnyMethod()
                .AllowAnyHeader()
    );
});

var jwtSection = builder.Configuration.GetSection("Jwt");
var jwtKey = jwtSection["Key"] ?? throw new InvalidOperationException("Jwt:Key is not configured.");
builder
    .Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSection["Issuer"],
            ValidAudience = jwtSection["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.Zero
        };
    });

var app = builder.Build();

var resetDatabase = app.Configuration.GetValue<bool>("Database:ResetOnStart");
using (var scope = app.Services.CreateScope())
{
    using (var db = scope.ServiceProvider.GetRequiredService<TripTalesContext>())
    {
        if (resetDatabase)
            db.Database.EnsureDeleted();
        db.Database.EnsureCreated();
        // Demo data with well-known passwords; seeding a database that already has it would fail.
        if (resetDatabase)
            db.SeedDatabase();
    }
}

app.UseHttpsRedirection();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.UseCors("AllowDevServer");

    var imagesPath = Path.Combine(builder.Environment.ContentRootPath, "Images");
    Directory.CreateDirectory(imagesPath);
    var routesPath = Directory.CreateDirectory(Path.Combine(builder.Environment.ContentRootPath, "Routes")).FullName;
    // The database is recreated on every start in development, so previously uploaded files would be orphaned.
    if (resetDatabase)
        foreach (var file in Directory.EnumerateFiles(imagesPath).Concat(Directory.EnumerateFiles(routesPath)))
            File.Delete(file);

    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(imagesPath),
        RequestPath = "/Images"
    });
}

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();

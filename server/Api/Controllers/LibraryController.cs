using System.Security.Claims;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using server.Application;
using server.Domain;
using server.Infrastructure;

namespace server.Controllers;

[ApiController]
[Route("api")]
public class LibraryController(LibraryDb db, IAntiforgery csrf, IWebHostEnvironment env) : LibraryControllerBase
{
    [HttpGet("auth/csrf")]
    public IActionResult Token() => Ok(new { token = csrf.GetAndStoreTokens(HttpContext).RequestToken });
    [HttpPost("auth/login")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(LoginInput input)
    {
        if (!env.IsDevelopment()) return StatusCode(403, new { message = "学習用ログインは開発環境専用です。" });
        var user = await db.Users.SingleOrDefaultAsync(x => x.Login == input.Login && x.Active);
        if (user is null || input.Password != "library") return Unauthorized(new { message = "ログイン名またはパスワードが違います。" });
        var identity = new ClaimsIdentity(new[] { new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Name), new Claim(ClaimTypes.Role, user.Role) }, CookieAuthenticationDefaults.AuthenticationScheme);
        await HttpContext.SignInAsync(new ClaimsPrincipal(identity));
        return Ok(new { user.Id, user.Name, user.Role });
    }
    [Authorize, HttpGet("auth/me")]
    public IActionResult Me() => Ok(new { id = UserId, name = User.Identity!.Name, role = User.FindFirstValue(ClaimTypes.Role) });
    [Authorize, HttpPost("auth/logout"), ValidateAntiForgeryToken]
    public async Task<IActionResult> Logout() { await HttpContext.SignOutAsync(); return NoContent(); }

}

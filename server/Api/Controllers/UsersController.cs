using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using server.Application;
using server.Domain;
using server.Infrastructure;

namespace server.Controllers;

[ApiController]
[Route("api")]
public class UsersController(LibraryDb db) : LibraryControllerBase
{
    [Authorize(Roles = "Admin"), HttpGet("users")]
    public async Task<IActionResult> Users() => Ok(await db.Users.OrderBy(x => x.Id).Select(x => new { x.Id, x.Login, x.Name, x.Role, x.Active }).ToListAsync());
    [Authorize(Roles = "Admin"), HttpPost("users"), ValidateAntiForgeryToken]
    public async Task<IActionResult> CreateUser(UserInput input)
    {
        if (input.Role is not ("User" or "Admin")) return BadRequest(new { message = "役割が不正です。" });
        if (await db.Users.AnyAsync(x => x.Login == input.Login.Trim())) return Conflict(new { message = "ログイン名が重複しています。" });
        db.Users.Add(new User { Login = input.Login.Trim(), Name = input.Name.Trim(), Role = input.Role, Active = input.Active });
        await db.SaveChangesAsync(); return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpPut("users/{id:int}"), ValidateAntiForgeryToken]
    public async Task<IActionResult> EditUser(int id, UserInput input)
    {
        var user = await db.Users.FindAsync(id);
        if (user is null) return NotFound();
        if (input.Role is not ("User" or "Admin")) return BadRequest(new { message = "役割が不正です。" });
        if (id == UserId && (!input.Active || input.Role != "Admin")) return BadRequest(new { message = "ログイン中の管理者は停止や権限変更ができません。" });
        if (!input.Active && await db.Loans.AnyAsync(x => x.UserId == id && x.ReturnedAt == null)) return Conflict(new { message = "貸出中の本があるため停止できません。" });
        if (await db.Users.AnyAsync(x => x.Id != id && x.Login == input.Login.Trim())) return Conflict(new { message = "ログイン名が重複しています。" });
        user.Login = input.Login.Trim(); user.Name = input.Name.Trim(); user.Role = input.Role; user.Active = input.Active;
        await db.SaveChangesAsync(); return NoContent();
    }
}

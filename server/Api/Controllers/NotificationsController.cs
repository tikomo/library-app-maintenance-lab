using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using server.Application;
using server.Domain;
using server.Infrastructure;

namespace server.Controllers;

[ApiController]
[Route("api")]
public class NotificationsController(LibraryDb db, IWebHostEnvironment env, OverdueService overdue) : LibraryControllerBase
{
    [Authorize, HttpGet("notifications")]
    public async Task<IActionResult> Notifications() => Ok(await db.Notifications.Where(x => x.UserId == UserId).OrderByDescending(x => x.Id)
        .Select(x => new { x.Id, x.Message, x.CreatedAt, x.ClearedAt }).ToListAsync());
    [Authorize, HttpPost("notifications/{id:int}/clear"), ValidateAntiForgeryToken]
    public async Task<IActionResult> Clear(int id)
    {
        var n = await db.Notifications.SingleOrDefaultAsync(x => x.Id == id && x.UserId == UserId);
        if (n is null) return NotFound();
        n.ClearedAt ??= DateTime.UtcNow; await db.SaveChangesAsync(); return NoContent();
    }
    [Authorize(Roles = "Admin"), HttpPost("development/overdue"), ValidateAntiForgeryToken]
    public async Task<IActionResult> RunOverdue(DateInput input)
    {
        if (!env.IsDevelopment()) return NotFound();
        return Ok(new { created = await overdue.Run(input.Date) });
    }
}

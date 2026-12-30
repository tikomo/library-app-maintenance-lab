using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace server.Controllers;
public abstract class LibraryControllerBase : ControllerBase
{
    protected int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    protected DateOnly Today => DateOnly.FromDateTime(DateTime.Now);
}

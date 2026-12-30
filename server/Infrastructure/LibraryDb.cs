using Microsoft.EntityFrameworkCore;
using server.Domain;

namespace server.Infrastructure;
public sealed class LibraryDb(DbContextOptions<LibraryDb> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Book> Books => Set<Book>();
    public DbSet<BookCopy> Copies => Set<BookCopy>();
    public DbSet<Loan> Loans => Set<Loan>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>().HasIndex(x => x.Login).IsUnique();
        b.Entity<BookCopy>().HasIndex(x => x.Code).IsUnique();
        b.Entity<Loan>().HasIndex(x => x.BookCopyId).IsUnique().HasFilter("\"ReturnedAt\" IS NULL");
        b.Entity<Notification>().HasIndex(x => x.LoanId).IsUnique();
        b.Entity<BookCopy>().HasOne(x => x.Book).WithMany().OnDelete(DeleteBehavior.Restrict);
        b.Entity<Loan>().HasOne(x => x.BookCopy).WithMany().OnDelete(DeleteBehavior.Restrict);
        b.Entity<Loan>().HasOne(x => x.User).WithMany().OnDelete(DeleteBehavior.Restrict);
        b.Entity<Notification>().HasOne(x => x.Loan).WithMany().OnDelete(DeleteBehavior.Restrict);
        b.Entity<Notification>().HasOne(x => x.User).WithMany().OnDelete(DeleteBehavior.Restrict);
        b.Entity<User>().HasData(new User { Id = 1, Login = "admin", Name = "図書館担当者", Role = "Admin" },
            new User { Id = 2, Login = "user", Name = "利用者", Role = "User" },
            new User { Id = 3, Login = "user2", Name = "別の利用者", Role = "User" });
        b.Entity<Book>().HasData(new Book { Id = 1, Title = "図書館の本", Author = "サンプル著者" },
            new Book { Id = 2, Title = "業務アプリ入門", Author = "サンプル著者" });
        b.Entity<BookCopy>().HasData(new BookCopy { Id = 1, BookId = 1, Code = "B0001" },
            new BookCopy { Id = 2, BookId = 1, Code = "B0002" },
            new BookCopy { Id = 3, BookId = 2, Code = "B0003" });
    }
}

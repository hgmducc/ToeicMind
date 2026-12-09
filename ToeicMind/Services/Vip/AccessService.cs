using ToeicMind.Models.Exams;
using ToeicMind.Repositories.Vip;

namespace ToeicMind.Services.Vip;

public interface IAccessService
{
    // ADMIN hoặc VIP còn hạn
    Task<bool> HasVipAsync(int? userId);

    Task<bool> CanUseAsync(int? userId, string access);
}

// Nhớ kết quả trong phạm vi một request
public class AccessService : IAccessService
{
    private readonly IVipRepository _repo;
    private (int UserId, bool Vip)? _memo;

    public AccessService(IVipRepository repo) => _repo = repo;

    public async Task<bool> HasVipAsync(int? userId)
    {
        if (userId is not { } id)
            return false;
        if (_memo is { } known && known.UserId == id)
            return known.Vip;
        var info = await _repo.GetVipInfoAsync(id);
        var vip = info is { } i && (i.Role == UserRole.ADMIN || i.VipExpiresAt > DateTime.UtcNow);
        _memo = (id, vip);
        return vip;
    }

    public async Task<bool> CanUseAsync(int? userId, string access) =>
        access != Access.Vip || await HasVipAsync(userId);
}

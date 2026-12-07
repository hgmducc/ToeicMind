using ToeicMind.DTOs.Dashboard.Request;
using ToeicMind.DTOs.Dashboard.Response;

namespace ToeicMind.Services.Dashboard;

public interface IDashboardService
{
    Task<AdminDashboardDto> GetAsync(AdminDashboardRequestDto query);
    Task<LearnerStatsDto> GetLearnerStatsAsync(int userId);
}

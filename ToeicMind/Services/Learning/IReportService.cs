namespace ToeicMind.Services.Learning;

public interface IReportService
{
    Task<(ReportDto? Result, string? Error)> CreateAsync(int userId, CreateReportRequestDto dto);
    Task<ReportPageDto> ListMineAsync(int userId, ReportListRequestDto query);
    Task<ReportPageDto> ListAllAsync(ReportListRequestDto query);
    Task<(ReportDto? Result, string? Error)> UpdateAsync(int reportId, int adminId, UpdateReportRequestDto dto);
}

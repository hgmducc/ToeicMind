namespace ToeicMind.Services.Learning;

public interface IExamPlayService
{
    Task<PlayResult<ExamModesDto>> GetModesAsync(int examId, string? ifNoneMatch);
    Task<PlayResult<List<PlayDirectionDto>>> GetDirectionsAsync(int userId, int examId, string? ifNoneMatch);
    Task<PlayResult<PartPlayDto>> GetPartAsync(
        int userId,
        int examId,
        byte partNo,
        bool includeMedia,
        string? ifNoneMatch
    );
    Task<PlayResult<PartMediaDto>> GetPartMediaAsync(int userId, int examId, byte partNo);
}

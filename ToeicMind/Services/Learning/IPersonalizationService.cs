namespace ToeicMind.Services.Learning;

public interface IPersonalizationService
{
    Task<LearnerProfileDto> GetProfileAsync(int userId);
    Task<LearnerProfileDto> SaveProfileAsync(int userId, SaveLearnerProfileRequestDto dto);
    Task<LearningPlanDto> GetPlanAsync(int userId);
}

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Tổng quan học tập và bộ từ cá nhân
[Route("api/me")]
[Authorize]
public class MeController : ApiControllerBase
{
    private readonly ILearnerService _learner;
    private readonly IUserVocabularyService _vocabulary;
    private readonly IPersonalizationService _personalization;

    public MeController(
        ILearnerService learner,
        IUserVocabularyService vocabulary,
        IPersonalizationService personalization
    )
    {
        _learner = learner;
        _vocabulary = vocabulary;
        _personalization = personalization;
    }

    [HttpGet("profile"), PersonalizationSchemaFilter]
    public async Task<IActionResult> Profile() => Ok(await _personalization.GetProfileAsync(UserId));

    [HttpPut("profile"), PersonalizationSchemaFilter]
    public async Task<IActionResult> SaveProfile([FromBody] SaveLearnerProfileRequestDto dto) =>
        Ok(await _personalization.SaveProfileAsync(UserId, dto));

    [HttpGet("learning-plan"), PersonalizationSchemaFilter]
    public async Task<IActionResult> LearningPlan() => Ok(await _personalization.GetPlanAsync(UserId));

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard([FromQuery] LearnerDashboardRequestDto query) =>
        Ok(await _learner.GetDashboardAsync(UserId, query));

    // Id 0 = nhóm từ lưu trước khi có bộ riêng
    [HttpGet("vocabulary/sets")]
    public async Task<IActionResult> VocabularySets() => Ok(await _vocabulary.ListSetsAsync(UserId));

    [HttpPost("vocabulary/sets")]
    public async Task<IActionResult> CreateVocabularySet([FromBody] SaveUserVocabSetRequestDto dto) =>
        Respond(await _vocabulary.CreateSetAsync(UserId, dto), StatusCodes.Status201Created);

    [HttpPut("vocabulary/sets/{id:int:min(1)}")]
    public async Task<IActionResult> RenameVocabularySet(int id, [FromBody] SaveUserVocabSetRequestDto dto) =>
        Respond(await _vocabulary.RenameSetAsync(UserId, id, dto));

    // Xóa bộ kèm từ, giữ tiến độ ôn
    [HttpDelete("vocabulary/sets/{id:int:min(1)}")]
    public async Task<IActionResult> DeleteVocabularySet(int id) =>
        Respond(await _vocabulary.DeleteSetAsync(UserId, id));

    [HttpGet("vocabulary")]
    public async Task<IActionResult> Vocabulary([FromQuery] UserVocabularyListRequestDto query) =>
        Ok(await _vocabulary.ListAsync(UserId, query));

    // Từ hệ thống (VocabId) hoặc từ tự thêm
    [HttpPost("vocabulary")]
    public async Task<IActionResult> SaveVocabulary([FromBody] SaveUserVocabularyRequestDto dto) =>
        Respond(await _vocabulary.SaveAsync(UserId, dto), StatusCodes.Status201Created);

    [HttpDelete("vocabulary/{id:int:min(1)}")]
    public async Task<IActionResult> DeleteVocabulary(int id) => Respond(await _vocabulary.DeleteAsync(UserId, id));
}

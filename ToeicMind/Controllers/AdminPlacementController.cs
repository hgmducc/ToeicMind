using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.Services.Learning;

namespace ToeicMind.Controllers;

// Quản trị bài kiểm tra đầu vào
[Route("api/admin/placement-tests")]
[Authorize(Roles = "ADMIN")]
[PersonalizationSchemaFilter]
public class AdminPlacementController : ApiControllerBase
{
    private readonly IPlacementService _placement;

    public AdminPlacementController(IPlacementService placement) => _placement = placement;

    [HttpGet]
    public async Task<IActionResult> List() => Ok(await _placement.ListAsync());

    [HttpGet("{id:int:min(1)}")]
    public async Task<IActionResult> Get(int id) => Respond(await _placement.GetAsync(id));

    [HttpPost]
    public async Task<IActionResult> Create(SavePlacementTestRequestDto dto) =>
        Respond(await _placement.SaveAsync(UserId, null, dto), StatusCodes.Status201Created);

    // Lượt đã làm vẫn giữ câu hỏi và kết quả cũ
    [HttpPut("{id:int:min(1)}")]
    public async Task<IActionResult> Update(int id, SavePlacementTestRequestDto dto) =>
        Respond(await _placement.SaveAsync(UserId, id, dto));

    // Xóa mềm, vẫn giữ kết quả của người học
    [HttpDelete("{id:int:min(1)}")]
    public async Task<IActionResult> Delete(int id) => Respond(await _placement.DeleteAsync(id));

    [HttpGet("candidates")]
    public async Task<IActionResult> Candidates([FromQuery] PlacementCandidateRequestDto query) =>
        Ok(await _placement.SearchCandidatesAsync(query));

    // Gợi ý bộ nhóm câu, không lưu
    [HttpPost("generate")]
    public async Task<IActionResult> Generate(GeneratePlacementRequestDto dto) =>
        Respond(await _placement.GenerateAsync(dto));
}

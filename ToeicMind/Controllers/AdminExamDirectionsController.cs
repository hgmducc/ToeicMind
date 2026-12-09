using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.DTOs.Exams.Request;
using ToeicMind.Services.Exams;

namespace ToeicMind.Controllers;

// Quản trị hướng dẫn làm bài dùng chung
[Route("api/admin/directions")]
[Authorize(Roles = "ADMIN")]
public class AdminExamDirectionsController : ApiControllerBase
{
    private readonly IExamContentService _content;

    public AdminExamDirectionsController(IExamContentService content) => _content = content;

    [HttpGet]
    public async Task<IActionResult> List(
        [FromQuery, Range(1, int.MaxValue)] int? examId,
        [FromQuery] bool effective = false
    ) => Ok(await _content.GetDirectionsAsync(examId, effective));

    // Nạp hướng dẫn mặc định, không ghi đè bản đã có
    [HttpPost("seed")]
    public async Task<IActionResult> SeedDefaults()
    {
        var (inserted, directions) = await _content.SeedDefaultDirectionsAsync();
        return Ok(
            new
            {
                inserted,
                total = directions.Count,
                directions,
            }
        );
    }

    [HttpPost]
    public async Task<IActionResult> Create(SaveDirectionRequestDto dto) =>
        Respond(await _content.SaveDirectionAsync(null, dto), StatusCodes.Status201Created);

    [HttpPut("{id:int:min(1)}")]
    public async Task<IActionResult> Update(int id, SaveDirectionRequestDto dto) =>
        Respond(await _content.SaveDirectionAsync(id, dto));
}

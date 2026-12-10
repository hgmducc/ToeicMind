using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ToeicMind.DTOs.Exams.Request;
using ToeicMind.Services.Exams;

namespace ToeicMind.Controllers;

// Ngân hàng câu hỏi để tạo đề: lấy nhóm câu có sẵn trong các đề khác (cụm Part 3, 4, 6, 7 lấy nguyên cụm)
[Route("api/admin/question-bank")]
[Authorize(Roles = "ADMIN")]
public class AdminQuestionBankController : ApiControllerBase
{
    private readonly IExamContentService _content;

    public AdminQuestionBankController(IExamContentService content) => _content = content;

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] QuestionBankRequestDto query) =>
        Ok(await _content.GetBankAsync(query));

    // Bộ đề/đề đang có nhóm câu (theo Part nếu truyền partNo), kèm số nhóm và số câu, cho ô lọc
    [HttpGet("sources")]
    public async Task<IActionResult> Sources([FromQuery] QuestionBankSourceRequestDto query) =>
        Ok(await _content.GetBankSourcesAsync(query));

    // Nội dung đầy đủ của các nhóm đã chọn (câu, đáp án, giải thích, từ vựng, audio cắt, media)
    [HttpGet("groups")]
    public async Task<IActionResult> Groups([FromQuery, Required, MinLength(1), MaxLength(200)] List<int> ids) =>
        Ok(await _content.GetBankGroupsAsync(ids));
}

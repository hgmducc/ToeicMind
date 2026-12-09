using ToeicMind.Repositories.Exams;

namespace ToeicMind.Repositories.Learning;

// Một dòng phẳng; clip sưu tầm không có đề/bộ đề
public record DictationItemRow(
    int ItemId,
    int? GroupId,
    int? ExamId,
    string? ExamCode,
    string? ExamTitle,
    int? ExamSetId,
    string? ExamSetName,
    byte PartNo,
    short? GroupOrder,
    short? FirstQuestionNo,
    int CategoryId,
    byte? LevelNo,
    int ClipCount,
    double? DurationSeconds,
    int PracticeCount,
    decimal? LastAccuracy,
    decimal? BestAccuracy,
    string? LastMode,
    DateTime? LastPracticedAt,
    bool VipOnly,
    string? SourceNote = null
);

// CategoryIds đã gồm loại con
public record DictationFilter(
    int? ItemId = null,
    int? ExamSetId = null,
    int? ExamId = null,
    byte? PartNo = null,
    IReadOnlyCollection<int>? CategoryIds = null,
    byte? LevelNo = null,
    int? SpecialTagId = null,
    string? Source = null
);

public record DictationClipRow(
    int ClipId,
    short Seq,
    string Role,
    string? Speaker,
    string TranscriptEn,
    string? TranslationVi,
    double? DurationSeconds,
    List<PlayMediaSource> Audio
);

public record DictationProgressRow(
    int PracticeCount,
    decimal? LastAccuracy,
    decimal? BestAccuracy,
    string? LastMode,
    DateTime LastPracticedAt
);

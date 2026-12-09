using ToeicMind.DTOs.Exams.Response;

namespace ToeicMind.Services.Learning;

// Duyệt cây phân loại câu hỏi
public static class CategoryTree
{
    public static ILookup<int, CategoryCatalogDto> ChildrenOf(IEnumerable<CategoryCatalogDto> categories) =>
        categories.Where(c => c.ParentCategoryId != null).ToLookup(c => c.ParentCategoryId!.Value);

    // Gồm cả nút gốc
    public static HashSet<int> Subtree(int rootId, ILookup<int, CategoryCatalogDto> children)
    {
        var ids = new HashSet<int> { rootId };
        var queue = new Queue<int>([rootId]);
        while (queue.Count > 0)
        {
            foreach (var child in children[queue.Dequeue()])
            {
                if (ids.Add(child.CategoryId))
                    queue.Enqueue(child.CategoryId);
            }
        }

        return ids;
    }
}

using FluentValidation;

namespace GlucoTrack.Application.Common;

public sealed record PagedResponse<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);

internal static class Paging
{
    public const int DefaultPageSize = 50;
    public const int MaximumPageSize = 100;

    /// <summary>Upper bound for the page number, so that (page - 1) * pageSize cannot overflow.</summary>
    public const int MaximumPage = 100_000;

    public static void PageRules<T>(this AbstractValidator<T> validator, Func<T, int> page, Func<T, int> pageSize)
    {
        validator.RuleFor(r => page(r)).InclusiveBetween(1, MaximumPage).OverridePropertyName("page");
        validator.RuleFor(r => pageSize(r)).InclusiveBetween(1, MaximumPageSize).OverridePropertyName("pageSize");
    }
}

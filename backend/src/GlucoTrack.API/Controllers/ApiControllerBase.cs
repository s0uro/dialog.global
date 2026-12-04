using FluentValidation;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace GlucoTrack.API.Controllers;

[ApiController]
[Produces("application/json")]
public abstract class ApiControllerBase : ControllerBase
{
    /// <summary>Validates with the registered FluentValidation validator; failures become 400 problem details.</summary>
    protected async Task ValidateAsync<T>(T request, CancellationToken cancellationToken)
    {
        var validator = HttpContext.RequestServices.GetRequiredService<IValidator<T>>();
        await validator.ValidateAndThrowAsync(request, cancellationToken).ConfigureAwait(false);
    }

    protected ObjectResult ProblemWithCode(int status, string title, string code)
    {
        var problem = ProblemDetailsFactory.CreateProblemDetails(HttpContext, status, title);
        problem.Extensions["code"] = code;
        return new ObjectResult(problem) { StatusCode = status, ContentTypes = { "application/problem+json" } };
    }

    /// <summary>Maps Identity errors (e.g. weak password) to a validation problem keyed by field, with codes for clients.</summary>
    /// <summary>400 with a field error and a stable code, e.g. a username that is already taken.</summary>
    protected ObjectResult FieldProblem(string field, string message, string code)
    {
        ModelState.AddModelError(field, message);
        var problem = ProblemDetailsFactory.CreateValidationProblemDetails(HttpContext, ModelState, StatusCodes.Status400BadRequest);
        problem.Extensions["code"] = code;
        return new ObjectResult(problem) { StatusCode = StatusCodes.Status400BadRequest, ContentTypes = { "application/problem+json" } };
    }

    protected ActionResult IdentityValidationProblem(IdentityResult result, string field)
    {
        foreach (var error in result.Errors)
        {
            ModelState.AddModelError(System.Text.Json.JsonNamingPolicy.CamelCase.ConvertName(field), error.Description);
        }

        var problem = ProblemDetailsFactory.CreateValidationProblemDetails(HttpContext, ModelState, StatusCodes.Status400BadRequest);
        problem.Extensions["identityErrors"] = result.Errors.Select(e => e.Code).ToArray();
        return new ObjectResult(problem) { StatusCode = StatusCodes.Status400BadRequest, ContentTypes = { "application/problem+json" } };
    }
}

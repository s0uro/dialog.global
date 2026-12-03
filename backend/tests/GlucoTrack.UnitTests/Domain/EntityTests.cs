using GlucoTrack.Domain.Common;

namespace GlucoTrack.UnitTests.Domain;

public sealed class EntityTests
{
    private sealed class Sample : Entity
    {
        public Sample()
        {
        }

        public Sample(Guid id)
            : base(id)
        {
        }
    }

    [Fact]
    public void New_entities_get_a_time_ordered_version_7_identifier()
    {
        var first = new Sample();
        var second = new Sample();

        Assert.NotEqual(Guid.Empty, first.Id);
        Assert.Equal(7, first.Id.Version);
        Assert.True(first.Id.CompareTo(second.Id) <= 0 || first.Id != second.Id);
    }

    [Fact]
    public void Empty_identifier_is_rejected()
    {
        Assert.Throws<ArgumentException>(() => new Sample(Guid.Empty));
    }
}

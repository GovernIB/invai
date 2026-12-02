package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.persistence.model.admUnit.AdmUnitEntity;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/**
 * Unit tests for {@link AdmUnitSpecification}, against a fully mocked {@link CriteriaBuilder}: a
 * predicate must be built for every filter that is set, and nothing for a filter that is not.
 */
@ExtendWith(MockitoExtension.class)
class AdmUnitSpecificationTest {

    @Mock
    private Root<AdmUnitEntity> root;

    @Mock
    private CriteriaQuery<?> query;

    @Mock
    private CriteriaBuilder cb;

    @Mock
    private Path<Object> path;

    @Mock
    private Expression<String> expression;

    @Mock
    private Predicate predicate;

    @SuppressWarnings({"unchecked", "rawtypes"})
    @BeforeEach
    void setUp() {
        lenient().when(root.get(anyString())).thenReturn((Path) path);
        lenient().when(cb.isNull(any())).thenReturn(predicate);
        lenient().when(cb.lower(any())).thenReturn(expression);
        lenient().when(cb.coalesce(any(Expression.class), any(Expression.class))).thenReturn(expression);
        lenient().when(cb.like(any(Expression.class), anyString())).thenReturn(predicate);
        lenient().when(cb.or(any(Predicate.class), any(Predicate.class))).thenReturn(predicate);
        lenient().when(cb.equal(any(), any(Object.class))).thenReturn(predicate);
        lenient().when(cb.greaterThanOrEqualTo(any(Expression.class), anyInt())).thenReturn(predicate);
        lenient().when(cb.and(any(Predicate[].class))).thenReturn(predicate);
        lenient().when(cb.and(any(Predicate.class), any(Predicate.class))).thenReturn(predicate);
    }

    private Predicate build(AdmUnitCriteria criteria) {
        Specification<AdmUnitEntity> specification = AdmUnitSpecification.filterByCriteria(criteria);
        Predicate result = specification.toPredicate(root, query, cb);
        assertNotNull(result);
        return result;
    }

    @Test
    void filterByCriteria_nullCriteria_onlyKeepsTheUnitsNotDeleted() {
        build(null);

        verify(root).get("deletedAt");
        verify(cb).isNull(path);
        verify(cb, never()).like(any(Expression.class), anyString());
        verify(cb, never()).equal(any(), any(Object.class));
        verify(cb, never()).greaterThanOrEqualTo(any(Expression.class), anyInt());
    }

    @Test
    void filterByCriteria_blankFilters_buildNoPredicateOfTheirOwn() {
        build(new AdmUnitCriteria("  ", "", " ", null));

        verify(cb, never()).like(any(Expression.class), anyString());
        verify(cb, never()).equal(any(), any(Object.class));
        verify(cb, never()).greaterThanOrEqualTo(any(Expression.class), anyInt());
    }

    @Test
    void filterByCriteria_search_matchesTheShownNameOrTheCodeIgnoringCase() {
        build(new AdmUnitCriteria("  SaLut ", null, null, null));

        verify(cb).coalesce(any(Expression.class), any(Expression.class));
        verify(cb, times(2)).like(any(Expression.class), eq("%salut%"));
        verify(cb).or(any(Predicate.class), any(Predicate.class));
    }

    @Test
    void filterByCriteria_state_matchesTheStateExactly() {
        build(new AdmUnitCriteria(null, " V ", null, null));

        verify(root).get("state");
        verify(cb).equal(path, "V");
    }

    @Test
    void filterByCriteria_parentCode_matchesTheDirectChildren() {
        build(new AdmUnitCriteria(null, null, "A04003003", null));

        verify(root).get("parentCode");
        verify(cb).equal(path, "A04003003");
    }

    @Test
    void filterByCriteria_minLevel_matchesFromThatLevel() {
        build(new AdmUnitCriteria(null, null, null, 2));

        verify(root).get("level");
        verify(cb).greaterThanOrEqualTo(any(Expression.class), eq(2));
    }

    @Test
    void nameContaining_matchesTheShownNameIgnoringCaseOfTheUnitsNotDeleted() {
        Specification<AdmUnitEntity> specification = AdmUnitSpecification.nameContaining("  SALUD ");

        assertNotNull(specification.toPredicate(root, query, cb));

        verify(cb).isNull(path);
        verify(cb).like(any(Expression.class), eq("%salud%"));
    }
}

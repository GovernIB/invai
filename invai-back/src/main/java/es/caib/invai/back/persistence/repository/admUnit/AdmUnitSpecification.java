package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.persistence.model.admUnit.AdmUnitEntity;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.NoArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Builds the JPA {@link Specification}s that query {@link AdmUnitEntity}.
 *
 * @since 1.0.8
 */
@NoArgsConstructor(access = lombok.AccessLevel.PRIVATE)
public final class AdmUnitSpecification {

    /**
     * Builds the specification of a listing: the active units that meet every filter of the criteria
     * that is not blank.
     *
     * @param criteria the filters, may be {@code null} to get every active unit
     * @return the specification
     */
    public static Specification<AdmUnitEntity> filterByCriteria(AdmUnitCriteria criteria) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));
            if (Objects.isNull(criteria)) {
                return cb.and(predicates.toArray(new Predicate[0]));
            }
            if (StringUtils.isNotBlank(criteria.getSearch())) {
                String pattern = "%" + criteria.getSearch().trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(shownName(root, cb)), pattern),
                        cb.like(cb.lower(root.get("code")), pattern)));
            }
            if (StringUtils.isNotBlank(criteria.getState())) {
                predicates.add(cb.equal(root.get("state"), criteria.getState().trim()));
            }
            if (StringUtils.isNotBlank(criteria.getParentCode())) {
                predicates.add(cb.equal(root.get("parentCode"), criteria.getParentCode().trim()));
            }
            if (Objects.nonNull(criteria.getMinLevel())) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("level"), criteria.getMinLevel()));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /**
     * Builds the specification of the active units whose shown name contains the text, ignoring case.
     *
     * @param text the text to look for, not blank
     * @return the specification
     */
    public static Specification<AdmUnitEntity> nameContaining(String text) {
        return (root, query, cb) -> cb.and(
                cb.isNull(root.get("deletedAt")),
                cb.like(cb.lower(shownName(root, cb)), "%" + text.trim().toLowerCase() + "%"));
    }

    /** The name shown for a unit: the co-official one, or the denomination when DIR3CAIB has no co-official one. */
    private static Expression<String> shownName(Root<AdmUnitEntity> root, CriteriaBuilder cb) {
        return cb.coalesce(root.<String>get("nameCooficial"), root.<String>get("name"));
    }
}

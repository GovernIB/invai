package es.caib.invai.back.persistence.repository.maintenance.general.commission;

import es.caib.invai.back.persistence.model.maintenance.general.commission.CommissionEntity;
import es.caib.invai.back.service.model.catalog.status.StatusEnum;
import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Utility factory class responsible for building programmatic JPA {@link Specification}
 * structures using the Criteria API.
 * <p>
 * Evaluates fields, checks for soft deletion states, and handles global full-text query
 * searches across primary and localized properties (e.g., Catalan name vs Spanish {@code nameEs}).
 * </p>
 *
 * @since 1.0.1
 */
public final class CommissionSpecification {

    /**
     * Suppresses default constructor instantiation routines to guarantee utility pattern isolation.
     */
    private CommissionSpecification() {
    }

    /**
     * Compiles variable search boundaries from an input criteria record, constructing
     * query expressions with appropriate mapping predicates.
     *
     * @param criteria DTO containing search filters, flags, and full-text keyword strings
     * @return a JPA {@link Specification} object targeting CommissionEntity query environments
     */
    public static Specification<CommissionEntity> filterByCriteria(CommissionCriteria criteria) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (Objects.isNull(criteria)) {
                return cb.and(predicates.toArray(new Predicate[0]));
            }

            Long statusId = criteria.getStatusId();
            if (Objects.nonNull(statusId)) {
                boolean isActive = StatusEnum.ACTIVE.getId().equals(statusId);
                predicates.add(isActive
                        ? cb.isNull(root.get("deletedAt"))
                        : cb.isNotNull(root.get("deletedAt"))
                );
            }

            if (Objects.nonNull(criteria.getName()) && !criteria.getName().trim().isEmpty()) {
                predicates.add(cb.like(cb.lower(root.get("name")), "%" + criteria.getName().toLowerCase() + "%"));
            }

            if (Objects.nonNull(criteria.getNameEs()) && !criteria.getNameEs().trim().isEmpty()) {
                predicates.add(cb.like(cb.lower(root.get("nameEs")), "%" + criteria.getNameEs().toLowerCase() + "%"));
            }

            if (Objects.nonNull(criteria.getCommissionType())) {
                predicates.add(cb.equal(root.get("commissionType"), criteria.getCommissionType()));
            }

            if (Objects.nonNull(criteria.getApprovalDateFrom())) {
                predicates.add(cb.greaterThanOrEqualTo(root.<LocalDate>get("approvalDate"), criteria.getApprovalDateFrom()));
            }

            if (Objects.nonNull(criteria.getApprovalDateTo())) {
                predicates.add(cb.lessThanOrEqualTo(root.<LocalDate>get("approvalDate"), criteria.getApprovalDateTo()));
            }

            if (Objects.nonNull(criteria.getExpedientNumber()) && !criteria.getExpedientNumber().trim().isEmpty()) {
                predicates.add(cb.equal(root.get("expedientNumber"), criteria.getExpedientNumber().trim()));
            }

            if (Objects.nonNull(criteria.getSearch()) && !criteria.getSearch().trim().isEmpty()) {
                String pattern = "%" + criteria.getSearch().toLowerCase() + "%";

                Predicate searchName = cb.like(cb.lower(root.get("name")), pattern);
                Predicate searchNameEs = cb.like(cb.lower(root.get("nameEs")), pattern);
                Predicate searchExpedientNumber = cb.like(cb.lower(root.get("expedientNumber")), pattern);

                predicates.add(cb.or(searchName, searchNameEs, searchExpedientNumber));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
package es.caib.invai.back.interna.admUnit;

import io.swagger.v3.oas.annotations.tags.Tag;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitDetailOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncDiffOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitTreeListOutputDTO;
import es.caib.invai.back.interna.application.core.DTO.ApplicationOutputDTO;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitCriteria;
import es.caib.invai.back.persistence.repository.application.core.ApplicationCriteria;
import es.caib.invai.back.service.facade.admUnit.AdmUnitService;
import es.caib.invai.back.service.facade.admUnit.AdmUnitSyncService;
import es.caib.invai.back.service.facade.application.core.ApplicationService;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import es.caib.invai.back.utils.Constants;
import es.caib.invai.back.utils.Utils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Objects;

/**
 * Internal REST controller of the organizational (administrative) units. The units are read from
 * the local copy of the DIR3CAIB tree, and the synchronization keeps that copy in line with
 * DIR3CAIB: it is the only thing here that queries DIR3CAIB.
 * <p>
 * Secured at the class level via Spring Method Security permissions, allowing execution to users
 * holding any of the application's roles. The endpoints that are not for every role (the detail of
 * a unit, its applications and the ones of the synchronization) set their own, stricter permission,
 * which prevails over the class one.
 * </p>
 *
 * @since 1.0.4
 */
@Tag(name = "Unitats administratives", description = "Consulta i sincronització d'unitats administratives (DIR3CAIB).")
@RestController
@RequestMapping("adm-unit")
@PreAuthorize(Constants.PRE_AUTH_ANY_ROLE)
public class AdmUnitController {

    /** Service facade handling business logic for administrative unit operations. */
    @Autowired
    private AdmUnitService admUnitService;

    /** Service facade of the synchronization of the units with DIR3CAIB. */
    @Autowired
    private AdmUnitSyncService admUnitSyncService;

    /** Service facade of the applications, which lists the ones assigned to a unit. */
    @Autowired
    private ApplicationService applicationService;

    /**
     * Lists a page of administrative units. By default, every unit valid for direct selection on an
     * {@code Application} — every unit at department (Conselleria) hierarchy level or below — which
     * backs the single administrative unit picker on the Application form: a department and any of
     * its descendants are equally valid choices, with no separate department-first step. It can be
     * narrowed down with {@code search} (matched against each unit's name or DIR3CAIB code),
     * {@code state} and {@code parentCode} (the direct children of a unit), and widened with
     * {@code minLevel} (for example {@code 1} to include the root unit). Units of every state are
     * listed unless {@code state} narrows it to one: {@code V} (valid), {@code E} (extinct),
     * {@code A} (annulled) or {@code T} (transitory). Without a sort, it is ordered by name.
     *
     * @param criteria the filters read from the query parameters, all optional
     * @param pageable pagination parameters (page, size, sorting fields) supplied by the client request
     * @return a {@link ResponseEntity} wrapping a {@link Page} of {@link AdmUnitOutputDTO} elements with an HTTP 200 status
     */
    @GetMapping
    public ResponseEntity<Page<AdmUnitOutputDTO>> getAll(AdmUnitCriteria criteria, Pageable pageable) {
        return ResponseEntity.ok(admUnitService.getAll(criteria, pageable));
    }

    /**
     * Lists the tree of administrative units, for the screen that shows the units as a tree: the top
     * units (the ones with no superior unit in the tree), each one carrying all the units below it in
     * {@code children}, nested. It takes the filters of {@link #getAll}: a unit that meets them is
     * returned together with the units above it (down to {@code minLevel}, which defaults to the
     * department level), and the units below it only if they meet the filters too. Every level is
     * ordered by name. It is not paged. The top units come inside an object, in the list {@code admUnit}.
     * Only {@code INV_SUPER}.
     *
     * @param criteria the filters read from the query parameters, all optional
     * @return an object with the top units and their descendants, and an HTTP 200 status
     */
    @PreAuthorize(Constants.PRE_AUTH_SUPER)
    @GetMapping("/tree")
    public ResponseEntity<AdmUnitTreeListOutputDTO> getTree(AdmUnitCriteria criteria) {
        return ResponseEntity.ok(admUnitService.getTree(criteria));
    }

    /**
     * Gets the detail of a unit: its own data, the units above it in the tree (from the root down to
     * its superior unit) and its valid direct children. Only {@code INV_SUPER}.
     *
     * @param code the DIR3CAIB code of the unit
     * @return the detail of the unit, with an HTTP 200 status
     */
    @PreAuthorize(Constants.PRE_AUTH_SUPER)
    @GetMapping("/{code}")
    public ResponseEntity<AdmUnitDetailOutputDTO> getByCode(@PathVariable String code) {
        return ResponseEntity.ok(admUnitService.getByCode(code));
    }

    /**
     * Lists a page of the applications assigned to a unit, that is, the ones whose administrative unit
     * is exactly this one: the applications of its child units are not included. The unit is not
     * looked up, so the applications of a unit that a synchronization removed or extinguished are still
     * listed. The rest of the filters of the list of applications ({@code applicationName}, {@code
     * statusId}, {@code quickSearch}...) can narrow it down; the unit of the route always prevails over
     * an {@code admUnitCode} sent as a parameter. Without a sort, it is ordered by name. Only {@code
     * INV_SUPER}.
     *
     * @param code     the DIR3CAIB code of the unit
     * @param criteria the other filters of the list of applications, all optional
     * @param pageable pagination parameters (page, size, sorting fields) supplied by the client request
     * @return a {@link Page} of applications with an HTTP 200 status, empty if none is assigned to the unit
     */
    @PreAuthorize(Constants.PRE_AUTH_SUPER)
    @GetMapping("/{code}/applications")
    public ResponseEntity<Page<ApplicationOutputDTO>> getApplications(
            @PathVariable String code, ApplicationCriteria criteria, @PageableDefault(sort = "name") Pageable pageable) {
        criteria.setAdmUnitCode(code);
        return ResponseEntity.ok(applicationService.getAll(criteria, pageable));
    }

    /**
     * Synchronizes the local copy of the units with DIR3CAIB: reads the tree from DIR3CAIB, compares
     * it with the copy, registers the differences and leaves the copy equal to DIR3CAIB. If DIR3CAIB
     * can't be read, or the changes can't be applied, the copy is left as it was and the failed
     * execution is registered with its reason. Only {@code INV_SUPER}.
     *
     * @return the execution, with how many units it added, modified and removed, and an HTTP 200 status
     */
    @PreAuthorize(Constants.PRE_AUTH_SUPER)
    @PostMapping("/sync")
    public ResponseEntity<AdmUnitSyncOutputDTO> sync() {
        return ResponseEntity.ok(admUnitSyncService.synchronize(AdmUnitSyncType.MANUAL, Utils.resolveCurrentUsername()));
    }

    /**
     * Gets the synchronization that was launched last, whatever its result, with its start and end
     * time. Only {@code INV_SUPER}.
     *
     * @return the execution with an HTTP 200 status, or an HTTP 204 if none has ever been launched
     */
    @PreAuthorize(Constants.PRE_AUTH_SUPER)
    @GetMapping("/sync/last")
    public ResponseEntity<AdmUnitSyncOutputDTO> getLastSync() {
        AdmUnitSyncOutputDTO last = admUnitSyncService.getLast();
        return Objects.isNull(last) ? ResponseEntity.noContent().build() : ResponseEntity.ok(last);
    }

    /**
     * Gets a page of the differences that a synchronization found: units added, removed and fields
     * modified. Only {@code INV_SUPER}.
     *
     * @param syncId   the execution
     * @param type     the kind of difference to return ({@code ADDED}, {@code REMOVED} or {@code MODIFIED}), optional
     * @param pageable pagination parameters (page, size, sorting fields) supplied by the client request
     * @return a {@link Page} of differences with an HTTP 200 status
     */
    @PreAuthorize(Constants.PRE_AUTH_SUPER)
    @GetMapping("/sync/{syncId}/differences")
    public ResponseEntity<Page<AdmUnitSyncDiffOutputDTO>> getSyncDifferences(
            @PathVariable Long syncId, @RequestParam(required = false) AdmUnitDiffType type, Pageable pageable) {
        return ResponseEntity.ok(admUnitSyncService.getDifferences(syncId, type, pageable));
    }
}

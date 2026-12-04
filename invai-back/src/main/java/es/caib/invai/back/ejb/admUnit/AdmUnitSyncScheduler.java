package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.config.BackgroundJobAuthentication;
import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.service.facade.admUnit.AdmUnitSyncService;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import es.caib.invai.back.utils.Constants;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Launches the synchronization of the organizational (administrative) units with DIR3CAIB on a schedule, so
 * nobody has to press the button. The moment is the Spring cron expression in
 * {@code es.caib.invai.admunit.sync.cron} (in the Madrid time zone); while the property is {@code -}, nothing
 * is scheduled. The property has no default, so it must be present in the system properties file. It only
 * triggers: the synchronization, its registration as an {@code AUTOMATED} execution and its rule that two never
 * run at once (also across nodes, as it is kept in the database) are those of {@link AdmUnitSyncService}.
 * <p>
 * The scheduler's thread has no user, so the synchronization runs under a system
 * {@link BackgroundJobAuthentication}: the changes are attributed to the system, and the call to
 * {@code invai-api-interna} that reads the DIR3CAIB tree carries the token of the integration account. In a
 * cluster the schedule must be enabled in one node only, or each node would synchronize in turn.
 * </p>
 *
 * @since 1.0.8
 */
@Component
@Slf4j
public class AdmUnitSyncScheduler {

    /** Facade synchronizing the units with DIR3CAIB. */
    @Autowired
    private AdmUnitSyncService admUnitSyncService;

    /**
     * Runs the synchronization and logs its outcome (the execution, with its result and reason, is also kept in
     * the database and shown by {@code GET adm-unit/sync/last}). Nothing is thrown: a failure of one run must not
     * stop the next ones.
     */
    @Scheduled(cron = "${es.caib.invai.admunit.sync.cron}", zone = "Europe/Madrid")
    public void launchSynchronization() {
        String executionId = UUID.randomUUID().toString();
        log.info("[{}] Scheduler: launching the synchronization of the administrative units", executionId);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(BackgroundJobAuthentication.ofSystem(Constants.SYSTEM_USER_FALLBACK));
        SecurityContextHolder.setContext(context);
        try {
            AdmUnitSyncOutputDTO sync = admUnitSyncService.synchronize(AdmUnitSyncType.AUTOMATED, Constants.SYSTEM_USER_FALLBACK);
            log.info("[{}] Scheduler: synchronization {} of the administrative units {} ({} added, {} modified, {} removed)",
                    executionId, sync.getId(), sync.getResult(), sync.getAddedCount(), sync.getModifiedCount(), sync.getRemovedCount());
        } catch (BusinessRuleException ex) {
            log.warn("[{}] Scheduler: the synchronization of the administrative units did not run: {}", executionId, ex.getMessage());
        } catch (RuntimeException ex) {
            log.error("[{}] Scheduler: the synchronization of the administrative units could not be launched", executionId, ex);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}

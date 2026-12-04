package es.caib.invai.back.ejb.application.dir3;

import es.caib.invai.back.interna.application.dir3.DTO.Dir3MismatchAuditStatusOutputDTO;
import es.caib.invai.back.service.facade.application.dir3.Dir3BackgroundAuditService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Launches the DIR3 audit of every application on a schedule, so nobody has to press the button. The moment is
 * the Spring cron expression in {@code es.caib.invai.dir3.audit.cron} (in the Madrid time zone); while the
 * property is {@code -}, nothing is scheduled. The property has no default, so it must be present in the
 * system properties file. It only triggers: the audit itself, its state and its
 * no-overlap rule are those of {@link Dir3BackgroundAuditService}, so the button and the schedule can never run
 * two audits at once on a node. The schedule is per application server node: in a cluster it must be enabled
 * in one node only.
 *
 * @since 1.0.8
 */
@Component
@Slf4j
public class Dir3AuditScheduler {

    /** Facade running the DIR3 audit of every application in the background. */
    @Autowired
    private Dir3BackgroundAuditService dir3BackgroundAuditService;

    /**
     * Launches the audit, which then runs in the background; the outcome is in the log (the worker writes
     * one line when it ends) and in {@code GET application/dir3/check-all/status}. Nothing is thrown: a failure of one run must not stop the
     * next ones.
     */
    @Scheduled(cron = "${es.caib.invai.dir3.audit.cron}", zone = "Europe/Madrid")
    public void launchAudit() {
        String executionId = UUID.randomUUID().toString();
        log.info("[{}] Scheduler: launching the DIR3 audit of every application", executionId);
        try {
            Dir3MismatchAuditStatusOutputDTO status = dir3BackgroundAuditService.startScheduled();
            log.info("[{}] Scheduler: DIR3 audit {} (started by {} at {})",
                    executionId, status.getState(), status.getStartedBy(), status.getStartedAt());
        } catch (RuntimeException ex) {
            log.error("[{}] Scheduler: the DIR3 audit could not be launched", executionId, ex);
        }
    }
}

package com.example.library.aspect;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.slf4j.Logger;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Qualifier;

@Aspect
@Component
public class RepositoryLoggingAspect {

    private final Logger logger;

    public RepositoryLoggingAspect(
            @Qualifier("repositoryLogger") Logger logger
    ) {
        this.logger = logger;
    }

    @Around("bean(*Repository)")
    public Object logRepositoryMethods(ProceedingJoinPoint joinPoint)
            throws Throwable {

        String methodName = joinPoint.getSignature().toShortString();

        long startTime = System.nanoTime();

        logger.info("Repository method started: {}", methodName);

        try {
            Object result = joinPoint.proceed();

            long executionTime =
                    (System.nanoTime() - startTime) / 1_000_000;

            logger.info(
                    "Repository method completed: {} in {} ms",
                    methodName,
                    executionTime
            );

            return result;

        } catch (Throwable exception) {

            long executionTime =
                    (System.nanoTime() - startTime) / 1_000_000;

            logger.error(
                    "Repository method failed: {} in {} ms",
                    methodName,
                    executionTime,
                    exception
            );

            throw exception;
        }
    }
}

package com.example.library.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.example.library.aspect.RepositoryLoggingAspect;

@Configuration
public class LoggingConfig {

    @Bean
    public Logger repositoryLogger() {
        return LoggerFactory.getLogger(
                RepositoryLoggingAspect.class
        );
    }
}

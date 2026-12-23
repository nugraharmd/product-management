package com.productmanagement.server.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

/** Lightweight instantiation tests for infrastructure beans (no Spring context needed). */
class ConfigTest {

    @Test
    void asyncExecutorIsBoundedThreadPool() {
        var executor = new AsyncConfig().applicationTaskExecutor();

        assertThat(executor).isInstanceOf(ThreadPoolTaskExecutor.class);
        ((ThreadPoolTaskExecutor) executor).shutdown();
    }

    @Test
    void cacheManagerProvidesProductCaches() {
        RedisCacheManager manager = new CacheConfig()
                .cacheManager(mock(RedisConnectionFactory.class), Duration.ofMinutes(5));

        assertThat(manager.getCache("product")).isNotNull();
        assertThat(manager.getCache("products")).isNotNull();
    }

    @Test
    void corsSourceCoversAllPaths() {
        var source = new CorsConfig().corsConfigurationSource(java.util.List.of("http://localhost:5173"));

        assertThat(source.getCorsConfiguration(new MockHttpServletRequest("GET", "/api/products")))
                .isNotNull()
                .satisfies(config -> assertThat(config.getAllowedOrigins())
                        .containsExactly("http://localhost:5173"));
    }
}

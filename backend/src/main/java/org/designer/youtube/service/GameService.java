package org.designer.youtube.service;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.mapper.GameMapper;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class GameService {
    private final GameMapper gameMapper;

    public Result<List<Map<String, Object>>> selectPublicGames() {
        return Result.success(gameMapper.selectPublicGames());
    }

    public Result<Map<String, Object>> selectById(Long gameId) {
        Map<String, Object> game = gameMapper.selectById(gameId);
        if (game == null) return Result.fail("游戏不存在");
        return Result.success(game);
    }
}

local fs = require 'bee.filesystem'
local stormlib = require 'ffi.stormlib'
local base = require 'backend.base_path'
local command = require 'backend.command'

local function abs(p)
    if not p then
        return nil
    end
    local path = fs.path(p)
    if not path:is_absolute() then
        path = fs.absolute(path, base)
    end
    return path
end

return function()
    local map = abs(command[2])
    local out = abs(command[3])
    local lines = {}

    local a = stormlib.open(map, true)
    if not a then
        lines[1] = 'OPEN_FAILED'
    else
        local names = {
            'war3map.j', 'war3map.wtg', 'war3map.wct', 'war3map.wts',
            'war3map.w3i', 'war3map.w3e', 'war3map.w3u', 'war3map.w3t',
            'war3map.w3b', 'war3map.w3d', 'war3map.w3a', 'war3map.w3h',
            'war3map.w3q', 'war3map.w3r', 'war3map.w3c', 'war3map.w3s',
            'war3map.doo', 'war3mapUnits.doo', 'war3map.shd', 'war3map.mmp',
            'war3map.wpm', 'war3map.imp', 'war3map.lua', 'war3map.lni',
            '(attributes)', '(listfile)', 'war3mapMap.blp', 'war3mapMap.tga',
        }
        for _, n in ipairs(names) do
            lines[#lines+1] = n .. '=' .. (a:has_file(n) and '1' or '0')
        end
        lines[#lines+1] = 'total=' .. a:number_of_files()
        a:close()
    end

    local f = assert(io.open(out:string(), 'wb'))
    f:write(table.concat(lines, '\r\n'))
    f:close()
end

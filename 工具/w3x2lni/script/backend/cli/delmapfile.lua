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
    local inner = command[3]
    local logfile = abs(command[4])

    local lines = {}
    local a = stormlib.open(map, false)
    if not a then
        lines[1] = 'OPEN_FAILED'
    else
        lines[#lines+1] = 'has_before=' .. tostring(a:has_file(inner))
        if a:has_file(inner) then
            a:remove_file(inner)
        end
        lines[#lines+1] = 'has_after=' .. tostring(a:has_file(inner))
        a:close()
    end

    if logfile then
        local lf = assert(io.open(logfile:string(), 'wb'))
        lf:write(table.concat(lines, '\r\n'))
        lf:close()
    end
end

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
    local name = command[3]
    local out = abs(command[4])

    local a = stormlib.open(map, true)
    if not a then
        return
    end
    local buf = a:load_file(name)
    if buf then
        local f = assert(io.open(out:string(), 'wb'))
        f:write(buf)
        f:close()
    end
    a:close()
end

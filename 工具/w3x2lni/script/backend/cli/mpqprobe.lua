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
    local archive = abs(command[2])
    local listfile = abs(command[3])
    local outdir = abs(command[4])
    local logfile = abs(command[5])

    local lines = {}
    local a = stormlib.open(archive, true)
    if not a then
        lines[1] = 'OPEN_FAILED'
    else
        lines[#lines+1] = 'files=' .. tostring(a:number_of_files())
        local f = io.open(listfile:string(), 'rb')
        if f then
            for name in f:lines() do
                name = name:gsub('\r', ''):gsub('^%s+', ''):gsub('%s+$', '')
                if #name > 0 then
                    local ok = a:has_file(name)
                    if ok then
                        local data = a:load_file(name)
                        local size = data and #data or -1
                        lines[#lines+1] = 'HIT ' .. name .. ' size=' .. tostring(size)
                        if outdir and data then
                            local out = fs.path(outdir) / fs.path(name:gsub('\\', '/'):match('[^/]+$'))
                            local of = io.open(out:string(), 'wb')
                            if of then
                                of:write(data)
                                of:close()
                            end
                        end
                    end
                end
            end
            f:close()
        else
            lines[#lines+1] = 'LISTFILE_MISSING'
        end
        a:close()
    end

    if logfile then
        local lf = assert(io.open(logfile:string(), 'wb'))
        lf:write(table.concat(lines, '\r\n'))
        lf:close()
    end
end

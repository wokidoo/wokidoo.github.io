-- Adds the hero image and Play / Source buttons to the top of every project
-- page, from the `image`, `play` and `repo` fields in its front matter.
-- Enabled for the projects/ folder in projects/_metadata.yml.

local function meta_string(meta, key)
  if meta[key] then return pandoc.utils.stringify(meta[key]) end
end

function Pandoc(doc)
  -- No write-up means the card links straight to play/repo, so leave the
  -- page empty: otherwise the buttons would count as its description.
  if #doc.blocks == 0 then return doc end

  local header = {}
  local image = meta_string(doc.meta, "image")
  if image then
    table.insert(header, pandoc.Div(pandoc.Plain(pandoc.Image("", image)), { class = "project-hero" }))
  end

  local links = {}
  for _, field in ipairs({ { "play", "Play it" }, { "repo", "Source code" } }) do
    local url = meta_string(doc.meta, field[1])
    if url then
      if #links > 0 then table.insert(links, pandoc.Space()) end
      table.insert(links, pandoc.Link(field[2], url, "",
        { class = "button", target = "_blank", rel = "noopener" }))
    end
  end
  if #links > 0 then
    table.insert(header, pandoc.Div(pandoc.Plain(links), { class = "button-row" }))
  end

  for i = #header, 1, -1 do table.insert(doc.blocks, 1, header[i]) end
  return doc
end

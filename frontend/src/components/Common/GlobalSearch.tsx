import {
  Input,
  InputGroup,
  InputLeftElement,
  VisuallyHidden,
} from "@chakra-ui/react"
import { useNavigate } from "@tanstack/react-router"
import { type FormEvent, useState } from "react"
import { FaSearch } from "react-icons/fa"

interface GlobalSearchProps {
  onSearch?: () => void
}

const GlobalSearch = ({ onSearch }: GlobalSearchProps) => {
  const navigate = useNavigate()
  const [query, setQuery] = useState("")

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedQuery = query.trim()
    if (!trimmedQuery) return

    navigate({
      to: "/search",
      search: { q: trimmedQuery },
    })
    onSearch?.()
  }

  return (
    <form onSubmit={handleSubmit}>
      <VisuallyHidden as="label" htmlFor="global-search">
        Global search
      </VisuallyHidden>
      <InputGroup mb={4}>
        <InputLeftElement pointerEvents="none">
          <FaSearch color="gray" />
        </InputLeftElement>
        <Input
          id="global-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
          borderRadius="8px"
          fontSize="sm"
        />
      </InputGroup>
    </form>
  )
}

export default GlobalSearch
